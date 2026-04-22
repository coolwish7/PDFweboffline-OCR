#!/bin/bash

# ========================================
#   墨析图文识别工具 - 启动脚本 (Linux)
# ========================================

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 检查并激活虚拟环境
if [ -d "venv" ]; then
    source venv/bin/activate
    echo "[使用虚拟环境启动...]"
else
    echo -e "\033[1;33m[警告] 未找到虚拟环境，使用系统Python...\033[0m"
fi

# 检查依赖是否安装
echo "[检查依赖...]"
python3 -c "import flask; import fitz; import pypdf; import pdfplumber; import pytesseract; from PIL import Image; import rapidocr_onnxruntime; import cv2; import docx" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "[依赖未安装，从本地dependencies目录安装...]"
    if [ -d "dependencies" ]; then
        pip3 install --no-index --find-links=dependencies -r requirements.txt
        if [ $? -ne 0 ]; then
            echo -e "\033[1;31m[错误] 依赖安装失败，请检查网络连接或dependencies目录...\033[0m"
            exit 1
        fi
    else
        echo -e "\033[1;31m[错误] dependencies目录不存在，请确保依赖包已下载...\033[0m"
        exit 1
    fi
fi

# 启动服务
echo "[启动服务...]"
python3 app.py > /dev/null 2>&1 &
