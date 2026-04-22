@echo off
chcp 65001 >nul
echo ========================================
echo   墨析图文识别工具 - 快速安装脚本
echo ========================================
echo.

echo [1/3] 正在检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python，请先安装Python 3.8+
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)
echo [OK] Python环境已就绪

echo.
echo [2/3] 正在安装依赖...
pip install -r requirements.txt
if errorlevel 1 (
    echo [错误] 依赖安装失败
    pause
    exit /b 1
)
echo [OK] 依赖安装完成

echo.
echo [3/3] 创建目录...
if not exist "uploads" mkdir uploads
if not exist "output" mkdir output
echo [OK] 目录创建完成

echo.
echo ========================================
echo   安装完成！
echo ========================================
echo.
echo 运行服务: python app.py
echo 访问地址: http://localhost:5000
echo.
echo 如需OCR功能，请安装Tesseract OCR:
echo   Windows: https://github.com/UB-Mannheim/tesseract/wiki
echo   Linux: sudo apt-get install tesseract-ocr tesseract-ocr-chi-sim
echo.
pause
