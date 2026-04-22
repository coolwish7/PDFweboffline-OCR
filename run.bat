@echo off
chcp 65001 >nul
cd /d "%~dp0"

:: 激活虚拟环境
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
) else (
    echo [警告] 未找到虚拟环境，正在使用系统Python...
)

:: 检查依赖是否安装
echo [检查依赖...]
python -c "import flask; import fitz; import pypdf; import pdfplumber; import pytesseract; from PIL import Image; import rapidocr_onnxruntime; import cv2; import docx" 2>nul
if %errorlevel% neq 0 (
    echo [依赖未安装，从本地dependencies目录安装...]
    if exist "dependencies" (
        pip install --no-index --find-links=dependencies -r requirements.txt
        if %errorlevel% neq 0 (
            echo [错误] 依赖安装失败，请检查网络连接或dependencies目录...
            pause
            exit /b 1
        )
    ) else (
        echo [错误] dependencies目录不存在，请确保依赖包已下载...
        pause
        exit /b 1
    )
)

:: 启动服务
echo [启动墨析图文识别工具...]
python app.py

pause
