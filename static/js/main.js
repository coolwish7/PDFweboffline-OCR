/**
 * 墨析图文识别工具 - 前端交互逻辑
 */

(function() {
    'use strict';

    // DOM Elements
    let uploadArea, fileInput;
    let resultSection, errorSection, errorMessage;
    let downloadBtn, resetBtn, errorResetBtn;
    let sourcePreview;
    let contentPreviewText;
    let sourcePageContent;
    let fileListSection, fileList, clearAllBtn;
    
    // 模态框元素
    let modalOverlay, modalTitle, modalBody, modalFooter, modalClose;

    // 源文件对比视图元素
    let prevPageSource, nextPageSource, pageInfoSource;
    let zoomInSource, zoomOutSource, zoomLevelSource;

    // State
    let selectedFiles = [];
    let fileQueue = [];
    let isProcessing = false;
    let currentProcessingFile = null;
    let currentResult = null;
    let currentPage = 1;
    let currentZoomSource = 72;
    
    // LocalStorage key
    const STORAGE_KEY = 'pdf_recognition_files';

    // 支持的文件格式
    const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.bmp', '.gif', '.tiff', '.tif'];

    // 等待 DOM 加载完成
    document.addEventListener('DOMContentLoaded', init);

    // 保存文件列表到本地存储
    function saveFilesToStorage() {
        // 只保存可序列化的数据
        const serializableFiles = selectedFiles.map(file => ({
            id: file.id,
            name: file.name,
            size: file.size,
            status: file.status,
            result: file.result // result 已经是可序列化的对象
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializableFiles));
    }

    // 从本地存储加载文件列表
    function loadFilesFromStorage() {
        const storedFiles = localStorage.getItem(STORAGE_KEY);
        if (storedFiles) {
            try {
                selectedFiles = JSON.parse(storedFiles);
                // 将状态为 processing 或 error 的文件重置为 pending
                selectedFiles.forEach(file => {
                    if (file.status === 'processing' || file.status === 'error') {
                        file.status = 'pending';
                    }
                });
                // 重新渲染文件列表
                selectedFiles.forEach(file => {
                    addFileToUI(file);
                });
                
                // 更新 UI
                if (selectedFiles.length > 0) {
                    uploadArea.classList.add('has-file');
                    const uploadText = uploadArea.querySelector('.upload-text');
                    const uploadHint = uploadArea.querySelector('.upload-hint');
                    if (uploadText) uploadText.textContent = `已选择 ${selectedFiles.length} 个文件`;
                if (uploadHint) uploadHint.textContent = '支持 PDF、图片格式，最大 100MB，可批量上传';
                if (fileListSection) fileListSection.hidden = false;
                }
            } catch (error) {
                console.error('加载文件列表失败:', error);
                selectedFiles = [];
            }
        }
    }

    function init() {
        // 获取 DOM 元素
        uploadArea = document.getElementById('uploadArea');
        fileInput = document.getElementById('fileInput');
        resultSection = document.getElementById('resultSection');
        errorSection = document.getElementById('errorSection');
        errorMessage = document.getElementById('errorMessage');
        downloadBtn = document.getElementById('downloadBtn');
        resetBtn = document.getElementById('resetBtn');
        errorResetBtn = document.getElementById('errorResetBtn');
        fileListSection = document.getElementById('fileListSection');
        fileList = document.getElementById('fileList');
        clearAllBtn = document.getElementById('clearAllBtn');
        
        // 模态框元素
        modalOverlay = document.getElementById('modalOverlay');
        modalTitle = document.getElementById('modalTitle');
        modalBody = document.getElementById('modalBody');
        modalFooter = document.getElementById('modalFooter');
        modalClose = document.getElementById('modalClose');

        // 预览元素
        sourcePreview = document.getElementById('sourcePreview');
        contentPreviewText = document.getElementById('contentPreviewText');
        sourcePageContent = document.getElementById('sourcePageContent');

        // 源文件对比视图控件
        prevPageSource = document.getElementById('prevPageSource');
        nextPageSource = document.getElementById('nextPageSource');
        pageInfoSource = document.getElementById('pageInfoSource');
        zoomInSource = document.getElementById('zoomInSource');
        zoomOutSource = document.getElementById('zoomOutSource');
        zoomLevelSource = document.getElementById('zoomLevelSource');

        // 标签切换
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => switchView(btn.dataset.view));
        });

        // 上传区域事件
        uploadArea.addEventListener('click', () => {
            if (!isProcessing) fileInput.click();
        });
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (!isProcessing) uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            if (isProcessing) return;
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleFileSelect(files);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0 && !isProcessing) {
                handleFileSelect(e.target.files);
            }
        });

        downloadBtn.addEventListener('click', downloadResult);
        resetBtn.addEventListener('click', resetUI);
        errorResetBtn.addEventListener('click', resetUI);
        clearAllBtn.addEventListener('click', clearFileList);

        // 源文件对比视图 - 翻页
        if (prevPageSource) {
            prevPageSource.addEventListener('click', () => {
                if (currentPage > 1) {
                    currentPage--;
                    updateSourceView();
                }
            });
        }

        if (nextPageSource) {
            nextPageSource.addEventListener('click', () => {
                if (currentResult && currentPage < currentResult.totalPages) {
                    currentPage++;
                    updateSourceView();
                }
            });
        }

        // 源文件对比视图 - 缩放
        if (zoomInSource) {
            zoomInSource.addEventListener('click', () => {
                if (currentZoomSource < 300) {
                    currentZoomSource += 8;
                    updateZoomSource();
                }
            });
        }

        if (zoomOutSource) {
            zoomOutSource.addEventListener('click', () => {
                if (currentZoomSource > 50) {
                    currentZoomSource -= 8;
                    updateZoomSource();
                }
            });
        }

        // 从本地存储加载文件列表
        loadFilesFromStorage();
        
        // 模态框关闭按钮事件
        if (modalClose) {
            modalClose.addEventListener('click', hideModal);
        }
        
        // 点击模态框背景关闭
        if (modalOverlay) {
            modalOverlay.addEventListener('click', (e) => {
                if (e.target === modalOverlay) {
                    hideModal();
                }
            });
        }
    }
    
    // 显示模态框
    function showModal(title, body, buttons, modalClass) {
        if (!modalOverlay || !modalTitle || !modalBody || !modalFooter) return;
        
        // 移除所有模态框类
        const modal = modalOverlay.querySelector('.modal');
        if (modal) {
            modal.classList.remove('modal-confirm', 'modal-alert');
            if (modalClass) {
                modal.classList.add(modalClass);
            }
        }
        
        modalTitle.textContent = title;
        modalBody.innerHTML = body;
        
        // 清空按钮区域
        modalFooter.innerHTML = '';
        
        // 添加按钮
        if (buttons && buttons.length > 0) {
            buttons.forEach(btn => {
                const button = document.createElement('button');
                button.className = btn.className || 'btn btn-outline';
                button.textContent = btn.text;
                button.addEventListener('click', () => {
                    if (btn.onClick) {
                        btn.onClick();
                    }
                    hideModal();
                });
                modalFooter.appendChild(button);
            });
        }
        
        modalOverlay.classList.add('active');
    }
    
    // 隐藏模态框
    function hideModal() {
        if (!modalOverlay) return;
        modalOverlay.classList.remove('active');
    }
    
    // 显示确认对话框
    function showConfirm(title, message, onConfirm) {
        const body = `<p>${message}</p>`;
        const buttons = [
            {
                text: '取消',
                className: 'btn btn-outline'
            },
            {
                text: '确定',
                className: 'btn btn-primary',
                onClick: onConfirm
            }
        ];
        showModal(title, body, buttons, 'modal-confirm');
    }
    
    // 显示提示对话框
    function showAlert(title, message) {
        const body = `<p>${message}</p>`;
        const buttons = [
            {
                text: '确定',
                className: 'btn btn-primary'
            }
        ];
        showModal(title, body, buttons, 'modal-alert');
    }

    // 标签切换
    function switchView(viewName) {
        // 更新标签按钮状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === viewName);
        });

        // 更新视图显示
        document.querySelectorAll('.view-content').forEach(view => {
            view.classList.toggle('active', view.id === 'view' + viewName.charAt(0).toUpperCase() + viewName.slice(1));
        });

        // 根据视图更新内容
        if (currentResult) {
            if (viewName === 'source') {
                updateSourceView();
            } else if (viewName === 'content') {
                updateContentView();
            }
        }
    }

    // 更新源文件对比视图
    function updateSourceView() {
        if (!currentResult) return;

        // 更新页面信息
        if (pageInfoSource) {
            pageInfoSource.textContent = currentPage + ' / ' + currentResult.totalPages;
        }
        if (prevPageSource) prevPageSource.disabled = currentPage <= 1;
        if (nextPageSource) nextPageSource.disabled = currentPage >= currentResult.totalPages;

        // 更新源文件预览
        if (currentResult.source_url) {
            const isPdf = currentResult.source_url.toLowerCase().endsWith('.pdf');
            if (isPdf) {
                const filename = currentResult.source_url.split('/api/source/')[1];
                if (sourcePreview) sourcePreview.src = '/api/source_page?filename=' + encodeURIComponent(filename) + '&page=' + currentPage;
            } else {
                if (sourcePreview) sourcePreview.src = currentResult.source_url;
            }
        }

        // 更新识别内容
        const page = currentResult.content.find(p => p.page === currentPage);
        if (sourcePageContent && page) {
            sourcePageContent.textContent = page.text;
        }

        // 更新缩放
        updateZoomSource();
    }

    // 更新内容预览视图
    function updateContentView() {
        if (!currentResult || !contentPreviewText) return;

        // 显示所有页面的完整内容
        let fullText = '';
        currentResult.content.forEach(function(page) {
            fullText += '\n--- 第 ' + page.page + ' 页 --\n\n' + page.text + '\n';
        });
        contentPreviewText.textContent = fullText.trim();
    }

    // 缩放控制
    function updateZoomSource() {
        if (sourcePreview) {
            sourcePreview.style.transform = 'scale(' + (currentZoomSource / 100) + ')';
            sourcePreview.style.transformOrigin = 'top left';
        }
        if (zoomLevelSource) zoomLevelSource.textContent = currentZoomSource + '%';
    }

    // File handling
    function handleFileSelect(files) {
        // 转换为数组
        const fileArray = Array.from(files);
        
        // 过滤并处理文件
        const validFiles = fileArray.filter(file => {
            const ext = '.' + file.name.toLowerCase().split('.').pop();
            
            if (!ALLOWED_EXTENSIONS.includes(ext)) {
                showError(`文件 ${file.name} 类型不支持。`);
                return false;
            }

            if (file.size > 100 * 1024 * 1024) {
                showError(`文件 ${file.name} 大小超过100MB限制`);
                return false;
            }

            return true;
        });

        if (validFiles.length === 0) return;

        // 添加到文件列表
        validFiles.forEach(file => {
            const fileItem = {
                id: generateId(),
                file: file,
                name: file.name,
                size: file.size,
                status: 'pending',
                result: null
            };
            selectedFiles.push(fileItem);
            addFileToUI(fileItem);
        });

        // 更新 UI
        uploadArea.classList.add('has-file');
        
        const uploadText = uploadArea.querySelector('.upload-text');
        const uploadHint = uploadArea.querySelector('.upload-hint');
        
        uploadText.textContent = `已选择 ${selectedFiles.length} 个文件`;
        uploadHint.textContent = '支持 PDF、图片格式，最大 100MB，可批量上传';
        


        // 显示文件列表
        if (fileListSection) fileListSection.hidden = false;
        
        // 保存到本地存储
        saveFilesToStorage();
        
        // 自动开始识别
        if (!isProcessing) {
            // 重置文件队列，只包含状态为 pending 且有 file 属性的文件
            fileQueue = selectedFiles.filter(file => file.status === 'pending' && file.file);
            
            // 检查是否有需要重新上传的文件
            const needReuploadFiles = selectedFiles.filter(file => file.status === 'pending' && !file.file);
            if (needReuploadFiles.length > 0) {
                const message = `有 ${needReuploadFiles.length} 个文件需要重新上传才能识别。<br><br>这些文件可能是页面刷新后从本地存储加载的，由于浏览器安全限制，无法保存文件对象。<br><br>请重新上传这些文件。`;
                showAlert('提示', message);
            }
            
            if (fileQueue.length > 0) {
                processNextFile();
            }
        }
    }

    // 生成唯一 ID
    function generateId() {
        return 'file_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    }

    // 添加文件到 UI
    function addFileToUI(fileItem) {
        if (!fileList) return;

        const fileItemEl = document.createElement('div');
        fileItemEl.className = 'file-item';
        fileItemEl.dataset.fileId = fileItem.id;

        // 根据文件状态设置状态文本和进度
        let statusText = '等待中';
        let progressWidth = '0%';
        
        if (fileItem.status === 'processing') {
            statusText = '处理中...';
            progressWidth = '60%';
        } else if (fileItem.status === 'success') {
            statusText = '处理完成';
            progressWidth = '100%';
        } else if (fileItem.status === 'error') {
            statusText = '处理失败';
            progressWidth = '0%';
        }
        
        fileItemEl.innerHTML = `
            <div class="file-item-header">
                <h3 class="file-name">${fileItem.name}</h3>
                <span class="file-status status-${fileItem.status}">${statusText}</span>
            </div>
            <div class="file-info">
                <span>${formatFileSize(fileItem.size)}</span>
            </div>
            <div class="file-progress">
                <div class="file-progress-bar" style="width: ${progressWidth}"></div>
            </div>
            <div class="file-actions">
                <button class="btn btn-outline view-btn" data-file-id="${fileItem.id}">
                    查看
                </button>
                <button class="btn btn-outline download-btn" data-file-id="${fileItem.id}" ${fileItem.status === 'success' && fileItem.result && fileItem.result.download_url ? '' : 'disabled'}>
                    下载
                </button>
            </div>
        `;

        fileList.appendChild(fileItemEl);

        // 绑定事件
        const viewBtn = fileItemEl.querySelector('.view-btn');
        const downloadBtn = fileItemEl.querySelector('.download-btn');

        if (viewBtn) {
            viewBtn.addEventListener('click', () => viewFileResult(fileItem.id));
        }

        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => downloadFileResult(fileItem.id));
        }
    }

    // 处理队列中的下一个文件
    async function processNextFile() {
        if (fileQueue.length === 0) {
            isProcessing = false;
            return;
        }

        isProcessing = true;

        // 获取下一个文件
        currentProcessingFile = fileQueue.shift();
        updateFileStatus(currentProcessingFile.id, 'processing', '处理中...');
        updateFileProgress(currentProcessingFile.id, 30);

        try {
            const formData = new FormData();
            formData.append('file', currentProcessingFile.file);
            formData.append('use_ocr', true);
            formData.append('filename', currentProcessingFile.name);

            updateFileProgress(currentProcessingFile.id, 60);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            updateFileProgress(currentProcessingFile.id, 80);

            const result = await response.json();

            if (result.success) {
                result.totalPages = result.content.length;
                currentProcessingFile.result = result;
                updateFileStatus(currentProcessingFile.id, 'success', '处理完成');
                updateFileProgress(currentProcessingFile.id, 100);
                
                // 启用下载按钮
                const fileItemEl = document.querySelector(`.file-item[data-file-id="${currentProcessingFile.id}"]`);
                if (fileItemEl) {
                    const downloadBtn = fileItemEl.querySelector('.download-btn');
                    if (downloadBtn) downloadBtn.disabled = false;
                }
            } else {
                updateFileStatus(currentProcessingFile.id, 'error', result.error || '处理失败');
            }
        } catch (error) {
            console.error('Network error:', error);
            updateFileStatus(currentProcessingFile.id, 'error', '网络错误');
        } finally {
            // 保存到本地存储
            saveFilesToStorage();
            currentProcessingFile = null;
            // 处理下一个文件
            processNextFile();
        }
    }

    // 更新文件状态
    function updateFileStatus(fileId, status, message) {
        const fileItemEl = document.querySelector(`.file-item[data-file-id="${fileId}"]`);
        if (!fileItemEl) return;

        const statusEl = fileItemEl.querySelector('.file-status');
        if (statusEl) {
            statusEl.className = `file-status status-${status}`;
            statusEl.textContent = message;
        }
        
        // 更新selectedFiles数组中的文件状态
        const fileIndex = selectedFiles.findIndex(file => file.id === fileId);
        if (fileIndex !== -1) {
            selectedFiles[fileIndex].status = status;
        }
    }

    // 更新文件进度
    function updateFileProgress(fileId, progress) {
        const fileItemEl = document.querySelector(`.file-item[data-file-id="${fileId}"]`);
        if (!fileItemEl) return;

        const progressBar = fileItemEl.querySelector('.file-progress-bar');
        if (progressBar) {
            progressBar.style.width = progress + '%';
        }
    }



    // 查看文件结果
    function viewFileResult(fileId) {
        const fileItem = selectedFiles.find(f => f.id === fileId);
        if (!fileItem || !fileItem.result) return;

        currentResult = fileItem.result;
        currentPage = 1;
        showResult(fileItem.result);
    }

    // 下载文件结果
    function downloadFileResult(fileId) {
        const fileItem = selectedFiles.find(f => f.id === fileId);
        if (!fileItem || !fileItem.result || !fileItem.result.download_url) return;

        window.location.href = fileItem.result.download_url;
    }

    // 清空文件列表
    function clearFileList() {
        if (isProcessing) return;

        // 显示确认对话框
        showConfirm('确认清空', '确定要清空所有文件吗？', () => {
            selectedFiles = [];
            fileQueue = [];
            if (fileList) fileList.innerHTML = '';
            if (fileListSection) fileListSection.hidden = true;

            // 重置上传区域
            uploadArea.classList.remove('has-file');
            const uploadText = uploadArea.querySelector('.upload-text');
            const uploadHint = uploadArea.querySelector('.upload-hint');
            
            if (uploadText) uploadText.textContent = '点击或拖拽文件到此处';
            if (uploadHint) uploadHint.textContent = '支持 PDF、图片格式，最大 100MB，可批量上传';
            
            // 清空本地存储
            localStorage.removeItem(STORAGE_KEY);
        });
    }

    // Show result
    function showResult(result) {
        if (errorSection) errorSection.hidden = true;
        if (resultSection) resultSection.hidden = false;

        // 初始化视图
        currentZoomSource = 72;

        // 默认显示源文件对比视图
        switchView('source');
    }

    // Download result
    function downloadResult() {
        if (currentResult && currentResult.download_url) {
            window.location.href = currentResult.download_url;
        }
    }

    // Show error
    function showError(message) {
        if (resultSection) resultSection.hidden = true;
        if (errorSection) {
            errorSection.hidden = false;
            if (errorMessage) errorMessage.textContent = message;
        }
    }

    // Reset UI
    function resetUI() {
        if (isProcessing) return;
        
        clearFileList();
        
        currentResult = null;
        currentPage = 1;
        
        if (fileInput) fileInput.value = '';
        if (resultSection) resultSection.hidden = true;
        if (errorSection) errorSection.hidden = true;
    }

    // Utility functions
    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }
})();