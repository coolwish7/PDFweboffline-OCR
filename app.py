# -*- coding: utf-8 -*-
"""
# 墨析图文识别工具 - 内网信创版
# 支持国产操作系统的图文识别系统
"""

import os
import uuid
import logging
from datetime import datetime
from flask import Flask, render_template, request, jsonify, send_file
from werkzeug.utils import secure_filename

# PDF处理库
import fitz  # PyMuPDF
import pypdf
import pdfplumber

# OCR支持
OCR_AVAILABLE = False
TESSERACT_AVAILABLE = False
RAPIDOCR_AVAILABLE = False

try:
    import pytesseract
    from PIL import Image
    # 配置Tesseract路径（Windows默认安装位置）
    import os
    tesseract_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    if os.path.exists(tesseract_path):
        pytesseract.pytesseract.tesseract_cmd = tesseract_path
    # 尝试检测tesseract命令是否可用
    import subprocess
    try:
        subprocess.run(["tesseract", "--version"], capture_output=True, check=True)
        TESSERACT_AVAILABLE = True
        OCR_AVAILABLE = True
        logging.info("Tesseract OCR 功能已启用")
    except (subprocess.SubprocessError, FileNotFoundError):
        TESSERACT_AVAILABLE = False
        logging.warning("Tesseract OCR 命令不可用，请安装 Tesseract OCR")
except ImportError as e:
    TESSERACT_AVAILABLE = False
    logging.warning(f"Tesseract OCR 功能不可用，请安装 pytesseract 和 Pillow: {e}")

# 尝试启用 RapidOCR
try:
    from rapidocr_onnxruntime import RapidOCR
    rapid_ocr = RapidOCR()
    RAPIDOCR_AVAILABLE = True
    OCR_AVAILABLE = True
    logging.info("RapidOCR 功能已启用")
except ImportError as e:
    RAPIDOCR_AVAILABLE = False
    logging.warning(f"RapidOCR 功能不可用，请安装 rapidocr-onnxruntime: {e}")

# 配置
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'output'
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'bmp', 'gif', 'tiff', 'tif'}
MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100MB

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['OUTPUT_FOLDER'] = OUTPUT_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH
app.config['ROOT_PATH'] = os.path.dirname(os.path.abspath(__file__))

# 确保目录存在
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def allowed_file(filename):
    """检查文件扩展名是否允许"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_text_with_pymupdf(pdf_path):
    """使用PyMuPDF提取文本"""
    try:
        text_content = []
        doc = fitz.open(pdf_path)
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text()
            if text.strip():
                text_content.append({
                    'page': page_num + 1,
                    'text': text.strip()
                })
        doc.close()
        # 即使没有提取到文本，也返回空列表而不是None
        # 这样可以区分"提取失败"和"没有文本内容"
        return text_content
    except Exception as e:
        logger.error(f"PyMuPDF提取失败: {str(e)}")
        return None


def extract_text_with_pdfplumber(pdf_path):
    """使用pdfplumber提取文本"""
    try:
        text_content = []
        with pdfplumber.open(pdf_path) as pdf:
            for page_num, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text and text.strip():
                    text_content.append({
                        'page': page_num + 1,
                        'text': text.strip()
                    })
        return text_content
    except Exception as e:
        logger.error(f"pdfplumber提取失败: {str(e)}")
        return None


def extract_text_with_pypdf(pdf_path):
    """使用pypdf提取文本"""
    try:
        text_content = []
        reader = pypdf.PdfReader(pdf_path)
        for page_num, page in enumerate(reader.pages):
            text = page.extract_text()
            if text and text.strip():
                text_content.append({
                    'page': page_num + 1,
                    'text': text.strip()
                })
        return text_content
    except Exception as e:
        logger.error(f"pypdf提取失败: {str(e)}")
        return None


def ocr_page(image_path, lang='chi_sim+eng'):
    """对图像进行OCR识别"""
    if not OCR_AVAILABLE:
        return None
    
    # 优先使用 RapidOCR
    if RAPIDOCR_AVAILABLE:
        try:
            from PIL import Image
            image = Image.open(image_path)
            result, _ = rapid_ocr(image)
            if result:
                text = '\n'.join([item[1] for item in result])
                return text.strip()
        except Exception as e:
            logger.error(f"RapidOCR识别失败: {str(e)}")
            # 回退到 Tesseract OCR
    
    # 回退到 Tesseract OCR
    if TESSERACT_AVAILABLE:
        try:
            image = Image.open(image_path)
            text = pytesseract.image_to_string(image, lang=lang)
            return text.strip()
        except Exception as e:
            logger.error(f"Tesseract OCR识别失败: {str(e)}")
            return None
    
    return None


def extract_text_with_ocr(pdf_path):
    """使用OCR提取文本（用于扫描版PDF）"""
    if not OCR_AVAILABLE:
        return None
    
    try:
        text_content = []
        doc = fitz.open(pdf_path)
        
        for page_num in range(len(doc)):
            page = doc[page_num]
            # 将页面转换为图像
            pix = page.get_pixmap(dpi=300)
            image_path = os.path.join(app.config['UPLOAD_FOLDER'], f'ocr_temp_{uuid.uuid4().hex}.png')
            pix.save(image_path)
            
            # OCR识别
            text = ocr_page(image_path)
            
            # 删除临时图像
            try:
                os.remove(image_path)
            except:
                pass
            
            if text:
                text_content.append({
                    'page': page_num + 1,
                    'text': text
                })
        
        doc.close()
        return text_content
    except Exception as e:
        logger.error(f"OCR处理失败: {str(e)}")
        return None


def extract_image_content(image_path, use_ocr=True):
    """提取图片内容（OCR识别）"""
    if not OCR_AVAILABLE:
        return None
    
    # 使用统一的 OCR 函数
    text = ocr_page(image_path)
    if text:
        return [{
            'page': 1,
            'text': text
        }]
    return None


def extract_pdf_content(pdf_path, use_ocr=False):
    """提取PDF/图片内容的主函数"""
    
    # 判断是否为图片文件
    ext = pdf_path.lower().split('.')[-1]
    image_extensions = {'png', 'jpg', 'jpeg', 'bmp', 'gif', 'tiff', 'tif'}
    
    if ext in image_extensions:
        # 图片文件，直接使用OCR
        text_content = extract_image_content(pdf_path)
        if text_content:
            return {
                'success': True,
                'method': 'OCR',
                'content': text_content
            }
        return {
            'success': False,
            'error': '图片OCR识别失败'
        }
    
    # PDF文件处理
    # 如果启用OCR，直接使用OCR
    if use_ocr and OCR_AVAILABLE:
        logger.info("用户选择使用OCR提取PDF内容")
        text_content = extract_text_with_ocr(pdf_path)
        if text_content:
            return {
                'success': True,
                'method': 'OCR',
                'content': text_content
            }
    
    # 按优先级尝试不同的文本提取方法
    methods = [
        ('PyMuPDF', extract_text_with_pymupdf),
        ('pdfplumber', extract_text_with_pdfplumber),
        ('pypdf', extract_text_with_pypdf)
    ]
    
    extracted_content = None
    used_method = None
    
    for method_name, extract_func in methods:
        logger.info(f"尝试使用{method_name}提取PDF内容")
        text_content = extract_func(pdf_path)
        if text_content:
            # 检查是否有实际文本内容
            total_chars = sum(len(page['text']) for page in text_content)
            if total_chars > 0:
                logger.info(f"{method_name}提取成功，共{total_chars}个字符")
                return {
                    'success': True,
                    'method': method_name,
                    'content': text_content,
                    'total_chars': total_chars
                }
            else:
                logger.info(f"{method_name}提取到空内容")
                extracted_content = text_content
                used_method = method_name
    
    # 如果所有方法都无法提取到文本，尝试OCR
    if OCR_AVAILABLE:
        logger.info("标准方法无法提取到文本，尝试OCR...")
        text_content = extract_text_with_ocr(pdf_path)
        if text_content:
            total_chars = sum(len(page['text']) for page in text_content)
            if total_chars > 0:
                logger.info(f"OCR提取成功，共{total_chars}个字符")
                return {
                    'success': True,
                    'method': 'OCR',
                    'content': text_content,
                    'total_chars': total_chars
                }
    
    # 如果所有方法都失败
    if extracted_content is not None:
        # 至少有一个方法成功打开了PDF，只是没有提取到文本
        logger.info(f"PDF打开成功，但未提取到文本内容")
        return {
            'success': True,
            'method': used_method,
            'content': extracted_content,
            'total_chars': 0,
            'message': 'PDF打开成功，但未提取到文本内容，可能是扫描版PDF'
        }
    
    logger.error("所有提取方法都失败")
    return {
        'success': False,
        'error': '无法提取PDF内容，可能是加密、损坏的PDF或需要OCR处理的扫描版PDF'
    }


@app.route('/')
def index():
    """主页面"""
    return render_template('index.html')


@app.route('/api/upload', methods=['POST'])
def upload_file():
    """上传并处理PDF文件"""
    if 'file' not in request.files:
        return jsonify({'success': False, 'error': '没有文件'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'success': False, 'error': '没有选择文件'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'success': False, 'error': '不支持的文件格式，请上传PDF文件'}), 400
    
    # 保存上传的文件
    filename = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4().hex}_{filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
    file.save(filepath)
    
    # 获取OCR选项
    use_ocr = request.form.get('use_ocr', 'false').lower() == 'true'
    
    # 获取前端传递的文件名（如果有）
    display_filename = request.form.get('filename', file.filename)
    
    try:
        # 提取内容
        result = extract_pdf_content(filepath, use_ocr=use_ocr)
        
        # 保存结果
        if result['success']:
            result_id = uuid.uuid4().hex
            result['file_id'] = result_id
            result['filename'] = display_filename
            result['processed_at'] = datetime.now().isoformat()
            
            # 保存为 DOCX 文件
            from docx import Document
            from docx.shared import Pt
            from docx.enum.text import WD_ALIGN_PARAGRAPH
            
            output_path = os.path.join(app.config['OUTPUT_FOLDER'], f"{result_id}.docx")
            doc = Document()
            
            # 添加标题
            title = doc.add_heading('', level=0)
            title.alignment = WD_ALIGN_PARAGRAPH.CENTER
            # 创建一个新的run，设置字体并添加整个标题文本
            title_run = title.add_run('PDF 内容识别结果')
            title_run.font.name = 'SimSun'
            title_run.font.size = Pt(16)
            
            # 添加文件信息
            info_paragraph = doc.add_paragraph()
            info_run = info_paragraph.add_run(f'文件名: {display_filename}')
            info_run.bold = True
            info_run.font.name = 'SimSun'
            info_run.font.size = Pt(12)
            info_paragraph.add_run('\n')
            time_run = info_paragraph.add_run(f'处理时间: {result["processed_at"]}')
            time_run.bold = True
            time_run.font.name = 'SimSun'
            time_run.font.size = Pt(12)
            
            # 添加分隔线
            doc.add_paragraph('=' * 50)
            
            # 添加内容，优化排版
            for page in result['content']:
                # 添加页码标题
                page_heading = doc.add_heading(f'第 {page["page"]} 页', level=1)
                # 设置页码标题字体
                for run in page_heading.runs:
                    run.font.name = 'SimSun'
                    run.font.size = Pt(14)
                # 第1页标题居中
                if page["page"] == 1:
                    page_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
                
                # 处理文本内容，优化段落
                text = page['text']
                # 按换行符分割段落
                paragraphs = text.split('\n')
                
                for para_text in paragraphs:
                    # 跳过空行
                    if not para_text.strip():
                        continue
                    
                    # 添加段落
                    para = doc.add_paragraph()
                    # 设置段落格式
                    para.space_after = Pt(12)
                    # 添加文本
                    run = para.add_run(para_text)
                    # 设置字体
                    run.font.name = 'SimSun'
                    run.font.size = Pt(12)
            
            # 保存 DOCX 文件
            doc.save(output_path)
            
            result['download_url'] = f"/api/download/{result_id}"
            
            # 保存源文件用于预览
            ext = filename.lower().split('.')[-1]
            if ext in {'png', 'jpg', 'jpeg', 'bmp', 'gif', 'tiff', 'tif'}:
                # 图片文件直接保存
                source_path = os.path.join(app.config['OUTPUT_FOLDER'], f"{result_id}_source.{ext}")
                import shutil
                shutil.copy(filepath, source_path)
                result['source_url'] = f"/api/source/{result_id}_source.{ext}"
            elif ext == 'pdf':
                # PDF文件保存副本
                source_path = os.path.join(app.config['OUTPUT_FOLDER'], f"{result_id}_source.pdf")
                import shutil
                shutil.copy(filepath, source_path)
                result['source_url'] = f"/api/source/{result_id}_source.pdf"
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"处理失败: {str(e)}")
        return jsonify({'success': False, 'error': f'处理失败: {str(e)}'}), 500
    
    finally:
        # 清理上传的文件
        try:
            if os.path.exists(filepath):
                os.remove(filepath)
                logger.info(f"已清理上传文件: {filepath}")
        except Exception as e:
            logger.error(f"清理上传文件失败: {str(e)}")
            pass


@app.route('/api/download/<result_id>')
def download_result(result_id):
    """下载识别结果"""
    # 检查 DOCX 文件
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], f"{result_id}.docx")
    if os.path.exists(output_path):
        return send_file(output_path, as_attachment=True, download_name='识别结果.docx')
    # 兼容旧的 TXT 文件
    output_path_txt = os.path.join(app.config['OUTPUT_FOLDER'], f"{result_id}.txt")
    if os.path.exists(output_path_txt):
        return send_file(output_path_txt, as_attachment=True, download_name='识别结果.txt')
    return jsonify({'success': False, 'error': '文件不存在'}), 404


@app.route('/api/source/<filename>')
def source_file(filename):
    """获取源文件预览"""
    source_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
    if os.path.exists(source_path):
        return send_file(source_path)
    return jsonify({'success': False, 'error': '文件不存在'}), 404


@app.route('/api/source_page')
def source_page():
    """获取源文件指定页预览（PDF）"""
    filename = request.args.get('filename', '')
    page_num = request.args.get('page', 1, type=int)
    
    if not filename:
        return jsonify({'success': False, 'error': '缺少文件名参数'}), 400
    
    # 清理文件名，只保留安全的文件名
    filename = os.path.basename(filename)
    
    source_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
    if not os.path.exists(source_path):
        return jsonify({'success': False, 'error': f'文件不存在: {filename}'}), 404
    
    if not filename.lower().endswith('.pdf'):
        return jsonify({'success': False, 'error': '非PDF文件不支持分页预览'}), 400
    
    try:
        doc = fitz.open(source_path)
        if page_num < 1 or page_num > len(doc):
            doc.close()
            return jsonify({'success': False, 'error': '页码超出范围'}), 400
        
        page = doc[page_num - 1]
        zoom = 2
        mat = fitz.Matrix(zoom, zoom)
        pix = page.get_pixmap(matrix=mat)
        
        img_path = os.path.join(app.config['OUTPUT_FOLDER'], f'temp_page_{uuid.uuid4().hex}.png')
        pix.save(img_path)
        doc.close()
        
        response = send_file(img_path, mimetype='image/png')
        
        @response.call_on_close
        def cleanup():
            try:
                os.remove(img_path)
            except:
                pass
        
        return response
        
    except Exception as e:
        logger.error(f"分页预览失败: {str(e)}")
        return jsonify({'success': False, 'error': f'分页预览失败: {str(e)}'}), 500


@app.route('/api/status')
def status():
    """获取系统状态"""
    return jsonify({
        'success': True,
        'ocr_available': OCR_AVAILABLE,
        'version': '1.0.0'
    })


@app.route('/favicon.ico')
def favicon():
    """提供favicon.ico文件"""
    return send_file(os.path.join(app.config['ROOT_PATH'], 'templates', 'favicon.ico'), mimetype='image/x-icon')


if __name__ == '__main__':
    print("=" * 50)
    print("墨析图文识别工具 - 内网信创版")
    print("=" * 50)
    print(f"OCR功能: {'已启用' if OCR_AVAILABLE else '未启用'}")
    print("服务地址: http://localhost:9993")
    print("按 Ctrl+C 停止服务")
    print("=" * 50)
    app.run(host='0.0.0.0', port=9993, debug=False)
