#!/bin/bash

# ========================================
#   墨析图文识别工具 - 虚拟环境设置 (Linux)
# ========================================

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "========================================"
echo "  墨析图文识别工具 - 虚拟环境设置"
echo "========================================"
echo ""

# 检查Python是否安装
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}[错误] 未检测到Python3，请先安装${NC}"
    exit 1
fi

echo "Python版本: $(python3 --version)"

# 检查虚拟环境是否存在
if [ -d "venv" ]; then
    echo ""
    echo -e "${YELLOW}[提示] 虚拟环境已存在${NC}"
    read -p "是否要重新创建？(y/N): " choice
    if [[ "$choice" =~ ^[Yy]$ ]]; then
        echo ""
        echo "[删除旧虚拟环境...]"
        rm -rf venv
    else
        echo ""
        echo "[使用现有虚拟环境...]"
        source venv/bin/activate
        python app.py
        exit 0
    fi
fi

# 创建虚拟环境
echo ""
echo "[创建虚拟环境...]"
python3 -m venv venv

if [ $? -ne 0 ]; then
    echo -e "${RED}[错误] 创建虚拟环境失败${NC}"
    exit 1
fi

# 激活虚拟环境
echo ""
echo "[激活虚拟环境...]"
source venv/bin/activate

# 升级pip
echo ""
echo "[升级pip...]"
pip install --upgrade pip

# 安装依赖
echo ""
echo "[安装项目依赖...]"
if [ -f "requirements.txt" ]; then
    pip install -r requirements.txt
    if [ $? -ne 0 ]; then
        echo -e "${RED}[错误] 安装依赖失败${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}[警告] 未找到requirements.txt，正在安装基础依赖...${NC}"
    pip install flask pymupdf pypdf pdfplumber pytesseract pillow
fi

echo ""
echo "========================================"
echo -e "  ${GREEN}虚拟环境设置完成！${NC}"
echo "========================================"
echo ""
echo "运行项目："
echo "  source venv/bin/activate"
echo "  python app.py"
echo ""
echo "或直接运行: ./run.sh"
echo ""
