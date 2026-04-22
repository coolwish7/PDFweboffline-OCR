# 墨析图文识别工具 - 部署详细说明

## 目录

- [环境要求](#环境要求)
- [Windows部署](#windows部署)
- [Linux部署](#linux部署)
- [生产环境部署](#生产环境部署)
- [多项目部署](#多项目部署)
- [常见问题](#常见问题)

---

## 离线部署

项目已内置所有依赖包，可在无网络环境下一键部署：

1. 确保 `dependencies` 目录存在且包含所有依赖包
2. 直接运行启动脚本：
   - Windows: `run.bat`
   - Linux: `./run.sh`

启动脚本会自动检查依赖并从本地 `dependencies` 目录安装，无需网络连接。

---

## 环境要求

| 组件 | 版本要求 | 说明 |
|------|----------|------|
| Python | 3.8+ | 编程语言环境 |
| Tesseract OCR | 3.x+ | OCR识别引擎（可选） |

---

## Windows部署

### 方式一：使用脚本（推荐）

1. **下载或克隆项目**
   ```bash
   git clone <项目地址>
   cd PDFweboffline
   ```

2. **运行设置脚本**
   ```
   双击 setup_venv.bat
   ```

   脚本会自动完成：
   - 检查Python环境
   - 创建虚拟环境 `venv`
   - 安装所有依赖包
   - 启动服务

3. **访问服务**
   浏览器打开 http://localhost:9993

### 方式二：手动部署

1. **打开命令提示符**
   ```bash
   cd d:\server\PDFweboffline
   ```

2. **创建虚拟环境**
   ```bash
   python -m venv venv
   ```

3. **激活虚拟环境**
   ```bash
   venv\Scripts\activate
   ```

4. **安装依赖**
   ```bash
   pip install -r requirements.txt
   ```

5. **启动服务**
   ```bash
   python app.py
   ```

### Windows服务开机自启（可选）

使用 Windows任务计划程序：

1. 打开"任务计划程序"
2. 创建基本任务
3. 设置触发器为"计算机启动"
4. 操作选择"启动程序"
5. 程序填写：`d:\server\PDFweboffline\venv\Scripts\python.exe`
6. 参数填写：`d:\server\PDFweboffline\app.py`
7. 起始位置：`d:\server\PDFweboffline`

---

## Linux部署

### 方式一：使用脚本（推荐）

1. **下载或克隆项目**
   ```bash
   git clone <项目地址>
   cd PDFweboffline
   ```

2. **添加执行权限并运行**
   ```bash
   chmod +x setup_venv.sh run.sh
   ./setup_venv.sh
   ```

3. **访问服务**
   浏览器打开 http://localhost:9993

### 方式二：手动部署

1. **进入项目目录**
   ```bash
   cd /path/to/PDFweboffline
   ```

2. **创建虚拟环境**
   ```bash
   python3 -m venv venv
   ```

3. **激活虚拟环境**
   ```bash
   source venv/bin/activate
   ```

4. **安装依赖**
   ```bash
   pip install -r requirements.txt
   ```

5. **安装Tesseract OCR（可选）**
   ```bash
   # Ubuntu/Debian
   sudo apt-get update
   sudo apt-get install tesseract-ocr
   sudo apt-get install tesseract-ocr-chi-sim  # 中文包

   # 麒麟/统信UOS (基于Debian/Ubuntu)
   sudo apt-get install tesseract-ocr tesseract-ocr-chi-sim
   ```

6. **启动服务**
   ```bash
   python app.py
   ```

### Linux服务开机自启（systemd）

创建服务文件：
```bash
sudo nano /etc/systemd/system/pdftool.service
```

写入内容：
```ini
[Unit]
Description=PDF Content Recognition Tool
After=network.target

[Service]
User=your_username
WorkingDirectory=/path/to/PDFweboffline
ExecStart=/path/to/PDFweboffline/venv/bin/python app.py
Restart=always

[Install]
WantedBy=multi-user.target
```

启用服务：
```bash
sudo systemctl daemon-reload
sudo systemctl enable pdftool
sudo systemctl start pdftool
```

管理命令：
```bash
sudo systemctl status pdftool   # 查看状态
sudo systemctl restart pdftool  # 重启
sudo systemctl stop pdftool     # 停止
```

---

## 生产环境部署

### 使用Gunicorn（Linux推荐）

1. **安装gunicorn**
   ```bash
   source venv/bin/activate
   pip install gunicorn
   ```

2. **启动服务**
   ```bash
   # 前台运行
   gunicorn -w 4 -b 0.0.0.0:9993 app:app

   # 后台运行
   gunicorn -w 4 -b 0.0.0.0:9993 app:app -D

   # 指定日志文件
   gunicorn -w 4 -b 0.0.0.0:9993 app:app --access-logfile access.log --error-logfile error.log -D
   ```

参数说明：
- `-w 4`: 4个工作进程
- `-b 0.0.0.0:9993`: 绑定地址和端口
- `-D`: 后台运行

### 使用Nginx反向代理

```nginx
server {
    listen 80;
    server_name your_domain.com;

    location / {
        proxy_pass http://127.0.0.1:9993;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## 多项目部署

### 方式一：使用虚拟环境（推荐）

每个项目使用独立的虚拟环境，完全隔离依赖。

### 方式二：修改端口

编辑 `app.py` 最后一行：
```python
app.run(host='0.0.0.0', port=5001)
```

不同项目使用不同端口，通过Nginx区分域名或路径。

### 方式三：使用Docker

创建 `Dockerfile`：
```dockerfile
FROM python:3.10-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 9993
CMD ["python", "app.py"]
```

构建和运行：
```bash
docker build -t pdf-tool .
docker run -d -p 5001:9993 --name pdf-tool pdf-tool
```

---

## 常见问题

### 1. 提示"网络错误，请检查服务是否运行"

**原因**：Flask服务未启动
**解决**：
- Windows: 运行 `run.bat` 或 `python app.py`
- Linux: 运行 `./run.sh` 或 `source venv/bin/activate && python app.py`

### 2. OCR识别功能不可用

**原因**：未安装Tesseract OCR
**解决**：
- Windows: 从 https://github.com/UB-Mannheim/tesseract/wiki 下载安装
- Linux: `sudo apt-get install tesseract-ocr tesseract-ocr-chi-sim`

### 3. 依赖安装失败

**原因**：网络问题或Python版本不兼容
**解决**：
- 升级pip: `pip install --upgrade pip`
- 使用国内镜像: `pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple`

### 4. 端口被占用

**原因**：9993端口已被其他程序占用
**解决**：
```bash
# Windows查看端口占用
netstat -ano | findstr :9993

# Linux查看端口占用
lsof -i:9993

# 修改为其他端口
# 编辑 app.py 将 port=9993 改为 port=5001
```

### 5. 文件上传失败

**原因**：文件大小超过限制或格式不支持
**解决**：
- 检查文件大小是否超过100MB
- 确认文件格式为PDF或图片

### 6. Linux下权限问题

**原因**：没有目录写入权限
**解决**：
```bash
chmod -R 755 /path/to/PDFweboffline
chmod -R 777 /path/to/PDFweboffline/uploads
chmod -R 777 /path/to/PDFweboffline/output
```

---

## 获取帮助

如有问题，请检查：
1. 控制台错误信息
2. Python依赖是否完整安装
3. 服务是否正常启动
4. 防火墙是否开放端口
