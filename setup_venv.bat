@echo off
chcp 65001 >nul
echo ========================================
echo   墨析图文识别工具 - 虚拟环境设置
echo ========================================
echo.

:: 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Python，请先安装Python 3.8+
    pause
    exit /b 1
)

:: 获取当前目录
set PROJECT_DIR=%~dp0

:: 进入项目目录
cd /d "%PROJECT_DIR%"

:: 检查虚拟环境是否已存在
if exist "venv\Scripts\activate.bat" (
    echo [提示] 虚拟环境已存在
    echo.
    echo 是否要重新创建虚拟环境？
    echo   Y - 删除并重新创建
    echo   N - 使用现有环境
    set /p choice=请选择 (Y/N):
    if /i "%choice%"=="Y" (
        echo.
        echo [删除旧虚拟环境...]
        rmdir /s /q venv
    ) else (
        goto :activate
    )
)

:: 创建虚拟环境
echo.
echo [创建虚拟环境...]
python -m venv venv

if errorlevel 1 (
    echo [错误] 创建虚拟环境失败
    pause
    exit /b 1
)

:: 升级pip
echo.
echo [升级pip...]
call venv\Scripts\pip.exe install --upgrade pip

:: 安装依赖
echo.
echo [安装项目依赖...]
if exist "requirements.txt" (
    call venv\Scripts\pip.exe install -r requirements.txt
    if errorlevel 1 (
        echo [错误] 安装依赖失败
        pause
        exit /b 1
    )
) else (
    echo [警告] 未找到requirements.txt，正在安装基础依赖...
    call venv\Scripts\pip.exe install flask pymupdf pypdf pdfplumber pytesseract pillow
)

echo.
echo ========================================
echo   虚拟环境设置完成！
echo ========================================
echo.
echo 运行项目：
echo   1. 激活虚拟环境：venv\Scripts\activate.bat
echo   2. 启动服务：python app.py
echo.
echo 或直接运行此脚本启动：
echo   run.bat
echo.

:activate
echo [激活虚拟环境...]
call venv\Scripts\activate.bat

echo.
echo [启动服务...]
python app.py

pause
