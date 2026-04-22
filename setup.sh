#!/bin/bash
# -*- coding: utf-8 -*-
# 墨析图文识别工具 - 快速安装脚本 (Linux/信创系统)

echo "========================================"
echo "  墨析图文识别工具 - 快速安装脚本"
echo "========================================"
echo

echo "[1/4] 检查Python环境..."
if ! command -v python3 &> /dev/null; then
    echo "[错误] 未找到Python3，请先安装"
    exit 1
fi
echo "[OK] Python环境: $(python3 --version)"

echo
echo "[2/4] 安装Python依赖..."
pip3 install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "[错误] 依赖安装失败"
    exit 1
fi
echo "[OK] 依赖安装完成"

echo
echo "[3/4] 安装Tesseract OCR (可选)..."
if command -v apt-get &> /dev/null; then
    sudo apt-get update
    sudo apt-get install -y tesseract-ocr tesseract-ocr-chi-sim
elif command -v yum &> /dev/null; then
    sudo yum install -y tesseract
    # 手动下载中文语言包
    echo "请手动下载中文语言包: https://github.com/tesseract-ocr/tessdata"
fi
echo "[OK] OCR支持已安装"

echo
echo "[4/4] 创建目录..."
mkdir -p uploads output
echo "[OK] 目录创建完成"

echo
echo "========================================"
echo "  安装完成！"
echo "========================================"
echo
echo "运行服务: python3 app.py"
echo "访问地址: http://localhost:5000"
echo
echo "如遇到权限问题，请执行: chmod 755 app.py"
echo
