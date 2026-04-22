# 墨析图文识别工具 - 内网信创版

基于Flask的轻量级图文识别系统，支持国产操作系统（麒麟、统信UOS等）

## 功能特性

- 支持上传PDF文件进行内容识别
- 支持上传图片文件（PNG、JPG等）进行OCR识别
- 自动识别PDF中的文本内容
- 支持扫描版PDF的OCR识别
- **双视图对比**：源文件与识别结果左右对照查看
- 支持PDF翻页浏览
- 支持图片缩放功能
- 支持识别结果导出下载
- 内网离线使用，无需互联网连接
- 适配国产信创系统

## 系统要求

- Python 3.8+
- 支持的操作系统：Windows、Linux（麒麟、统信UOS等）

## 快速部署

### 在线部署

#### Windows

1. 双击运行 `setup_venv.bat`
2. 等待自动创建虚拟环境并安装依赖
3. 服务启动后访问 http://localhost:9993

或手动启动：
```bash
run.bat
```

#### Linux

1. 添加执行权限并运行设置脚本：
```bash
chmod +x setup_venv.sh run.sh
./setup_venv.sh
```

2. 服务启动后访问 http://localhost:9993

或手动启动：
```bash
./run.sh
```

### 离线部署

项目已内置所有依赖包，可在无网络环境下一键部署：

1. 确保 `dependencies` 目录存在且包含所有依赖包
2. 直接运行启动脚本：
   - Windows: `run.bat`
   - Linux: `./run.sh`

启动脚本会自动检查依赖并从本地 `dependencies` 目录安装，无需网络连接。

## 目录结构

```
PDFweboffline/
├── app.py              # 主应用
├── requirements.txt    # Python依赖
├── README.md           # 说明文档
├── DEPLOY.md           # 部署详细说明
├── setup_venv.bat      # Windows环境设置脚本
├── run.bat             # Windows启动脚本
├── setup_venv.sh       # Linux环境设置脚本
├── run.sh              # Linux启动脚本
├── templates/          # HTML模板
│   └── index.html      # 主界面
├── static/             # 静态资源
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
├── uploads/            # 上传文件目录（自动创建）
└── output/             # 识别结果目录（自动创建）
```

## 配置说明

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| 端口 | 9993 | 服务监听端口 |
| 最大文件大小 | 100MB | 上传文件大小限制 |
| 支持格式 | PDF、图片 | 可识别的文件格式 |

### 修改端口

编辑 `app.py`，修改最后一行：
```python
app.run(host='0.0.0.0', port=9993)  # 改为你需要的端口
```

## OCR支持

如需支持扫描版PDF的OCR识别，需要安装Tesseract OCR：

### Linux (包括信创系统)

```bash
# Debian/Ubuntu/麒麟/统信UOS
sudo apt-get install tesseract-ocr
sudo apt-get install tesseract-ocr-chi-sim  # 中文语言包
```

### Windows

从 https://github.com/UB-Mannheim/tesseract/wiki 下载安装

安装后确保 Tesseract 可执行文件路径正确（默认已在代码中配置）

## 技术栈

- 后端：Flask (Python)
- 前端：原生HTML/CSS/JavaScript
- PDF处理：PyMuPDF、pypdf、pdfplumber
- OCR：pytesseract + Tesseract

## 常见问题

### Q: 提示"网络错误，请检查服务是否运行"
A: 确保已启动 `python app.py`，服务正在运行

### Q: OCR识别功能不可用
A: 检查是否已安装 Tesseract OCR

### Q: 多项目部署冲突
A: 使用虚拟环境（setup_venv脚本已处理）或修改端口号

## 许可证

MIT License
