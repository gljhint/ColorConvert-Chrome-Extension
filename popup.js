// ColorConvert Chrome Extension - Popup Script

class ColorConvertPopup {
    constructor() {
        this.currentColor = '#FF0000';
        this.recentColors = [];
        this.savedPalettes = [];
        this.analysisData = null;
        
        this.init();
    }
    
    async init() {
        await this.loadStorage();
        this.bindEvents();
        this.updateColorDisplay();
        this.loadRecentColors();
        this.loadSavedPalettes();
    }
    
    // 从存储中加载数据
    async loadStorage() {
        try {
            const result = await chrome.storage.sync.get([
                'recentColors', 'savedPalettes', 'defaultFormat', 'settings', 'lastPickedColor', 'pickedTimestamp'
            ]);
            
            this.recentColors = result.recentColors || [];
            this.savedPalettes = result.savedPalettes || [];
            this.settings = result.settings || {
                defaultFormat: 'hex',
                maxRecentColors: 20,
                enableNotifications: true
            };
            
            // 如果是首次使用，添加一些示例颜色
            if (this.recentColors.length === 0 && !result.recentColors) {
                this.recentColors = ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF'];
                this.saveStorage();
            }
            
            // 检查是否有通过右键菜单选择的新颜色
            if (result.lastPickedColor && result.pickedTimestamp) {
                const now = Date.now();
                const timeDiff = now - result.pickedTimestamp;
                
                // 如果颜色是在最近30秒内选择的，则自动应用
                if (timeDiff < 30000) {
                    this.updateColor(result.lastPickedColor);
                    this.showToast(`Applied color from page picker: ${result.lastPickedColor}`, 'success');
                    
                    // 清除已使用的颜色
                    chrome.storage.sync.remove(['lastPickedColor', 'pickedTimestamp']);
                }
            }
        } catch (error) {
            console.error('Failed to load storage:', error);
        }
    }
    
    // 保存到存储
    async saveStorage() {
        try {
            await chrome.storage.sync.set({
                recentColors: this.recentColors,
                savedPalettes: this.savedPalettes,
                settings: this.settings
            });
        } catch (error) {
            console.error('Failed to save storage:', error);
        }
    }
    
    // 绑定事件
    bindEvents() {
        // Tab切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
        
        // 颜色选择器相关
        document.getElementById('pick-color-btn').addEventListener('click', () => {
            this.activateColorPicker();
        });
        
        document.getElementById('color-input').addEventListener('input', (e) => {
            this.handleColorInput(e.target.value);
        });
        
        document.getElementById('color-picker').addEventListener('input', (e) => {
            this.updateColor(e.target.value);
        });
        
        document.getElementById('random-color-btn').addEventListener('click', () => {
            this.generateRandomColor();
        });
        
        document.getElementById('save-color-btn').addEventListener('click', () => {
            this.saveCurrentColor();
        });
        
        document.getElementById('harmonies-btn').addEventListener('click', () => {
            this.showColorHarmonies();
        });
        
        // 转换器相关
        document.getElementById('convert-btn').addEventListener('click', () => {
            this.convertColors();
        });
        
        document.getElementById('copy-results-btn').addEventListener('click', () => {
            this.copyResults();
        });
        
        document.getElementById('export-csv-btn').addEventListener('click', () => {
            this.exportCSV();
        });
        
        document.getElementById('clear-results-btn').addEventListener('click', () => {
            this.clearResults();
        });
        
        // 调色板相关
        document.getElementById('generate-palette-btn').addEventListener('click', () => {
            this.generatePaletteFromPage();
        });
        
        document.getElementById('palette-base-color').addEventListener('input', (e) => {
            this.updatePaletteBaseColor(e.target.value);
        });
        
        document.getElementById('palette-color-picker').addEventListener('input', (e) => {
            this.updatePaletteBaseColor(e.target.value);
        });
        
        document.getElementById('generate-harmony-btn').addEventListener('click', () => {
            this.generateHarmonyPalette();
        });
        
        document.getElementById('save-palette-btn').addEventListener('click', () => {
            this.saveCurrentPalette();
        });
        
        document.getElementById('export-palette-btn').addEventListener('click', () => {
            this.exportPalette();
        });
        
        // 分析器相关
        document.getElementById('analyze-page-btn').addEventListener('click', () => {
            this.analyzeCurrentPage();
        });
        
        document.getElementById('export-analysis-btn').addEventListener('click', () => {
            this.exportAnalysis();
        });
        
        // 其他事件
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.openSettings();
        });
        
        document.getElementById('help-btn').addEventListener('click', () => {
            this.showHelp();
        });
        
        // 复制按钮事件委托
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('copy-btn') || e.target.classList.contains('result-copy')) {
                const color = e.target.dataset.color;
                if (color) {
                    this.copyToClipboard(color);
                }
            }
        });
        
        // 监听来自background和content script的消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'COLOR_PICKED') {
                this.handlePickedColor(message.data);
            } else if (message.type === 'COLOR_PICKED_TO_POPUP') {
                this.handlePickedColor(message.data);
            } else if (message.type === 'COLOR_PICKER_CLOSED') {
                this.showToast('Color picker closed', 'info');
            }
        });
    }
    
    // 切换标签页
    switchTab(tabName) {
        // 更新按钮状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // 显示对应内容
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }
    
    // 激活颜色选择器
    async activateColorPicker() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // 检查是否为受限页面
            if (isRestrictedUrl(tab.url)) {
                this.showToast('Cannot pick colors on this page (browser restrictions)', 'error');
                return;
            }
            
            // 使用Chrome原生的EyeDropper API（如果可用）
            if ('EyeDropper' in window) {
                try {
                    const eyeDropper = new EyeDropper();
                    const result = await eyeDropper.open();
                    this.updateColor(result.sRGBHex);
                    this.showToast(`Color picked: ${result.sRGBHex}`, 'success');
                    return;
                } catch (error) {
                    // 用户取消或其他错误，继续使用自定义选择器
                }
            }
            
            // 告诉用户可以使用原生色彩选择器
            this.showToast('Tip: Use the color picker input below, or use right-click menu for page picker', 'info');
            
            // 聚焦到原生颜色选择器
            const colorPickerInput = document.getElementById('color-picker');
            if (colorPickerInput) {
                colorPickerInput.focus();
                colorPickerInput.click();
            }
            
        } catch (error) {
            console.error('Color picker error:', error);
            this.showToast('Failed to activate color picker', 'error');
        }
    }
    
    // 处理选中的颜色
    handlePickedColor(data) {
        const color = data.backgroundColor !== 'rgba(0, 0, 0, 0)' ? data.backgroundColor : data.textColor;
        this.updateColor(color);
        this.showToast(`Color picked: ${color}`, 'success');
    }
    
    // 处理颜色输入
    handleColorInput(value) {
        const validation = ColorUtils.validateColor(value);
        if (validation.isValid) {
            this.updateColor(value);
        }
    }
    
    // 更新当前颜色
    updateColor(color) {
        this.currentColor = color;
        this.updateColorDisplay();
        this.addToRecentColors(color);
        
        // 同步颜色输入框
        document.getElementById('color-input').value = color;
        
        // 尝试同步颜色选择器
        const rgb = ColorUtils.normalizeToRgb(color);
        if (rgb) {
            const hex = ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
            document.getElementById('color-picker').value = hex;
        }
    }
    
    // 更新颜色显示
    updateColorDisplay() {
        const formats = ColorUtils.convertToAllFormats(this.currentColor);
        if (!formats) return;
        
        // 更新预览
        const preview = document.querySelector('.color-preview');
        preview.style.backgroundColor = formats.hex;
        
        // 更新颜色值显示
        document.querySelector('.color-value').textContent = formats.hex;
        
        // 更新格式显示
        const formatItems = document.querySelectorAll('.format-item');
        if (formatItems.length >= 2) {
            formatItems[0].textContent = `RGB: ${formats.rgbValues.r}, ${formats.rgbValues.g}, ${formats.rgbValues.b}`;
            formatItems[1].textContent = `HSL: ${formats.hslValues.h}, ${formats.hslValues.s}%, ${formats.hslValues.l}%`;
        }
        
        // 更新复制按钮
        const copyBtn = document.querySelector('.copy-btn');
        copyBtn.dataset.color = formats.hex;
    }
    
    // 生成随机颜色
    generateRandomColor() {
        const randomColor = ColorUtils.generateRandomColor('hex');
        this.updateColor(randomColor);
        this.showToast('Random color generated', 'success');
    }
    
    // 保存当前颜色
    saveCurrentColor() {
        this.addToRecentColors(this.currentColor);
        this.showToast('Color saved to history', 'success');
    }
    
    // 显示颜色和谐方案
    showColorHarmonies() {
        const modal = document.getElementById('color-modal');
        const modalBody = modal.querySelector('.modal-body');
        
        const harmonies = ['complementary', 'triadic', 'analogous', 'monochromatic', 'splitComplementary'];
        let content = '<div class="color-details">';
        
        harmonies.forEach(type => {
            const colors = ColorUtils.generateColorHarmony(this.currentColor, type);
            content += `
                <div class="harmony-section">
                    <h4>${type.charAt(0).toUpperCase() + type.slice(1).replace(/([A-Z])/g, ' $1')}</h4>
                    <div class="harmony-colors">
                        <div class="harmony-color" style="background: ${this.currentColor};" 
                             title="Base: ${this.currentColor}" data-color="${this.currentColor}"></div>
                        ${colors.map(color => 
                            `<div class="harmony-color" style="background: ${color};" 
                                  title="${color}" data-color="${color}"></div>`
                        ).join('')}
                    </div>
                </div>
            `;
        });
        
        content += '</div>';
        modalBody.innerHTML = content;
        
        // 添加点击事件
        modalBody.querySelectorAll('.harmony-color').forEach(colorDiv => {
            colorDiv.addEventListener('click', () => {
                this.updateColor(colorDiv.dataset.color);
                this.hideModal();
            });
        });
        
        this.showModal();
    }
    
    // 转换颜色
    convertColors() {
        const input = document.getElementById('input-colors').value.trim();
        const fromFormat = document.getElementById('from-format').value;
        const toFormat = document.getElementById('to-format').value;
        
        if (!input) {
            this.showToast('Please enter colors to convert', 'warning');
            return;
        }
        
        const colors = input.split('\n').filter(line => line.trim());
        const results = document.getElementById('conversion-results');
        results.innerHTML = '';
        
        colors.forEach(color => {
            const trimmed = color.trim();
            const formats = ColorUtils.convertToAllFormats(trimmed);
            
            if (formats) {
                const resultItem = document.createElement('div');
                resultItem.className = 'result-item';
                
                const targetColor = formats[toFormat] || 'Invalid';
                
                resultItem.innerHTML = `
                    <div class="result-color" style="background: ${formats.hex};"></div>
                    <div class="result-text">${trimmed} → ${targetColor}</div>
                    <button class="result-copy" data-color="${targetColor}">📋</button>
                `;
                
                results.appendChild(resultItem);
            } else {
                const resultItem = document.createElement('div');
                resultItem.className = 'result-item';
                resultItem.innerHTML = `
                    <div class="result-color" style="background: #ccc;"></div>
                    <div class="result-text">${trimmed} → Invalid color</div>
                    <span style="color: #dc3545;">❌</span>
                `;
                results.appendChild(resultItem);
            }
        });
        
        this.showToast(`Converted ${colors.length} colors`, 'success');
    }
    
    // 复制转换结果
    copyResults() {
        const results = document.querySelectorAll('.result-text');
        const text = Array.from(results).map(el => el.textContent).join('\n');
        this.copyToClipboard(text);
    }
    
    // 导出CSV
    exportCSV() {
        const results = document.querySelectorAll('.result-item');
        if (results.length === 0) {
            this.showToast('No results to export', 'warning');
            return;
        }
        
        let csv = 'Original,Converted\n';
        results.forEach(item => {
            const text = item.querySelector('.result-text').textContent;
            const [original, converted] = text.split(' → ');
            csv += `"${original}","${converted}"\n`;
        });
        
        this.downloadFile(csv, 'color-conversions.csv', 'text/csv');
        this.showToast('Results exported to CSV', 'success');
    }
    
    // 清除结果
    clearResults() {
        document.getElementById('conversion-results').innerHTML = '';
        document.getElementById('input-colors').value = '';
        this.showToast('Results cleared', 'info');
    }
    
    // 从页面生成调色板
    async generatePaletteFromPage() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // 检查是否为受限页面
            if (isRestrictedUrl(tab.url)) {
                this.showToast('Cannot analyze colors on this page (browser restrictions)', 'error');
                return;
            }
            
            // 显示加载状态
            const btn = document.getElementById('generate-palette-btn');
            const originalText = btn.innerHTML;
            btn.innerHTML = '⏳ Analyzing...';
            btn.disabled = true;
            
            const results = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: () => {
                    // 限制处理元素数量，避免性能问题
                    const maxElements = 1000;
                    const colors = new Set();
                    const elements = Array.from(document.querySelectorAll('*')).slice(0, maxElements);
                    
                    elements.forEach((element, index) => {
                        // 分批处理，避免阻塞
                        if (index % 100 === 0 && index > 0) {
                            return; // 简单的分批处理
                        }
                        
                        try {
                            const style = getComputedStyle(element);
                            const colorProps = [style.color, style.backgroundColor];
                            
                            colorProps.forEach(color => {
                                if (color && 
                                    color !== 'rgba(0, 0, 0, 0)' && 
                                    color !== 'transparent' &&
                                    color !== 'rgba(0, 0, 0, 0)' &&
                                    !color.includes('inherit') &&
                                    colors.size < 20) {
                                    colors.add(color);
                                }
                            });
                        } catch (e) {
                            // 忽略无法获取样式的元素
                        }
                    });
                    
                    return Array.from(colors);
                }
            });
            
            // 恢复按钮状态
            btn.innerHTML = originalText;
            btn.disabled = false;
            
            const pageColors = results[0].result || [];
            if (pageColors.length > 0) {
                this.displayPalette(pageColors);
                this.showToast(`Generated palette with ${pageColors.length} colors`, 'success');
            } else {
                this.showToast('No colors found on this page', 'warning');
            }
        } catch (error) {
            console.error('Palette generation error:', error);
            
            // 恢复按钮状态
            const btn = document.getElementById('generate-palette-btn');
            btn.innerHTML = '🌈 Generate from Page';
            btn.disabled = false;
            
            this.showToast('Failed to analyze page colors', 'error');
        }
    }
    
    // 更新调色板基础颜色
    updatePaletteBaseColor(color) {
        document.getElementById('palette-base-color').value = color;
        document.getElementById('palette-color-picker').value = color;
    }
    
    // 生成和谐调色板
    generateHarmonyPalette() {
        const baseColor = document.getElementById('palette-base-color').value;
        const harmonyType = document.getElementById('harmony-type').value;
        
        const validation = ColorUtils.validateColor(baseColor);
        if (!validation.isValid) {
            this.showToast('Invalid base color', 'error');
            return;
        }
        
        const harmonyColors = ColorUtils.generateColorHarmony(baseColor, harmonyType);
        const palette = [baseColor, ...harmonyColors];
        
        this.displayPalette(palette);
        this.showToast(`Generated ${harmonyType} palette`, 'success');
    }
    
    // 显示调色板
    displayPalette(colors) {
        const paletteDisplay = document.getElementById('generated-palette');
        paletteDisplay.innerHTML = '';
        
        colors.forEach(color => {
            const formats = ColorUtils.convertToAllFormats(color);
            if (formats) {
                const colorDiv = document.createElement('div');
                colorDiv.className = 'palette-color';
                colorDiv.style.backgroundColor = formats.hex;
                colorDiv.dataset.color = formats.hex;
                colorDiv.title = `${formats.hex} - Click to use as base color`;
                
                colorDiv.addEventListener('click', () => {
                    // 更新主颜色选择器
                    this.updateColor(formats.hex);
                    
                    // 更新调色板的基础颜色
                    this.updatePaletteBaseColor(formats.hex);
                    
                    // 切换到颜色选择器标签页显示选中的颜色
                    this.switchTab('picker');
                    
                    // 显示提示
                    this.showToast(`Base color set to ${formats.hex}`, 'success');
                });
                
                paletteDisplay.appendChild(colorDiv);
            }
        });
        
        this.currentPalette = colors.map(color => {
            const formats = ColorUtils.convertToAllFormats(color);
            return formats ? formats.hex : color;
        });
    }
    
    // 保存当前调色板
    saveCurrentPalette() {
        if (!this.currentPalette || this.currentPalette.length === 0) {
            this.showToast('No palette to save', 'warning');
            return;
        }
        
        const name = prompt('Enter palette name:') || `Palette ${Date.now()}`;
        const palette = {
            id: Date.now(),
            name: name,
            colors: this.currentPalette,
            created: new Date().toISOString()
        };
        
        this.savedPalettes.push(palette);
        this.saveStorage();
        this.loadSavedPalettes();
        this.showToast('Palette saved', 'success');
    }
    
    // 导出调色板
    exportPalette() {
        if (!this.currentPalette || this.currentPalette.length === 0) {
            this.showToast('No palette to export', 'warning');
            return;
        }
        
        const paletteData = {
            name: 'ColorConvert Palette',
            colors: this.currentPalette.map(color => {
                const formats = ColorUtils.convertToAllFormats(color);
                return formats || { hex: color };
            }),
            created: new Date().toISOString()
        };
        
        this.downloadFile(
            JSON.stringify(paletteData, null, 2),
            'palette.json',
            'application/json'
        );
        
        this.showToast('Palette exported', 'success');
    }
    
    // 分析当前页面
    async analyzeCurrentPage() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // 检查是否为受限页面
            if (isRestrictedUrl(tab.url)) {
                this.showToast('Cannot analyze this page (browser restrictions)', 'error');
                return;
            }
            
            // 显示加载状态
            const btn = document.getElementById('analyze-page-btn');
            const originalText = btn.innerHTML;
            btn.innerHTML = '⏳ Analyzing...';
            btn.disabled = true;
            
            // 获取选项设置
            const includeDetails = document.getElementById('include-element-details').checked;
            const highlightIssues = document.getElementById('highlight-issues').checked;
            
            const results = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: (includeDetails, highlightIssues) => {
                    const colorAnalysis = {
                        totalElements: 0,
                        colorCount: 0,
                        dominantColors: [],
                        contrastIssues: [],
                        url: window.location.href,
                        timestamp: new Date().toISOString()
                    };
                    
                    const colors = new Map();
                    const maxElements = 500;
                    const elements = Array.from(document.querySelectorAll('*')).slice(0, maxElements);
                    
                    colorAnalysis.totalElements = elements.length;
                    
                    // 创建XPath辅助函数
                    function getElementXPath(element) {
                        if (!includeDetails) return '';
                        
                        if (element.id) {
                            return `//*[@id="${element.id}"]`;
                        }
                        
                        const parts = [];
                        while (element && element.nodeType === Node.ELEMENT_NODE) {
                            let nbOfPreviousSiblings = 0;
                            let hasNextSiblings = false;
                            let sibling = element.previousSibling;
                            while (sibling) {
                                if (sibling.nodeType === Node.ELEMENT_NODE && sibling.nodeName === element.nodeName) {
                                    nbOfPreviousSiblings++;
                                }
                                sibling = sibling.previousSibling;
                            }
                            sibling = element.nextSibling;
                            while (sibling) {
                                if (sibling.nodeType === Node.ELEMENT_NODE && sibling.nodeName === element.nodeName) {
                                    hasNextSiblings = true;
                                    break;
                                }
                                sibling = sibling.nextSibling;
                            }
                            
                            const index = nbOfPreviousSiblings || hasNextSiblings ? `[${nbOfPreviousSiblings + 1}]` : '';
                            parts.push(element.nodeName.toLowerCase() + index);
                            element = element.parentNode;
                        }
                        return parts.length ? '/' + parts.reverse().join('/') : '';
                    }
                    
                    elements.forEach((element, index) => {
                        try {
                            const style = getComputedStyle(element);
                            const textColor = style.color;
                            const bgColor = style.backgroundColor;
                            
                            // 统计颜色使用频率
                            [textColor, bgColor].forEach(color => {
                                if (color && 
                                    color !== 'rgba(0, 0, 0, 0)' && 
                                    color !== 'transparent' &&
                                    !color.includes('inherit')) {
                                    colors.set(color, (colors.get(color) || 0) + 1);
                                }
                            });
                            
                            // 检查对比度
                            if (element.textContent && element.textContent.trim() &&
                                textColor && bgColor && 
                                textColor !== 'rgba(0, 0, 0, 0)' && 
                                bgColor !== 'rgba(0, 0, 0, 0)') {
                                
                                const getColorValues = (color) => {
                                    const match = color.match(/\d+/g);
                                    return match ? match.map(Number) : [0, 0, 0];
                                };
                                
                                const [r1, g1, b1] = getColorValues(textColor);
                                const [r2, g2, b2] = getColorValues(bgColor);
                                
                                const l1 = (0.299 * r1 + 0.587 * g1 + 0.114 * b1) / 255;
                                const l2 = (0.299 * r2 + 0.587 * g2 + 0.114 * b2) / 255;
                                
                                const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                                
                                if (contrast < 4.5 && colorAnalysis.contrastIssues.length < 25) {
                                    const issue = {
                                        element: element.tagName.toLowerCase(),
                                        textColor: textColor,
                                        backgroundColor: bgColor,
                                        contrast: contrast.toFixed(2),
                                        severity: contrast < 3 ? 'fail' : 'warning',
                                        textContent: element.textContent.trim().substring(0, 50) + (element.textContent.trim().length > 50 ? '...' : ''),
                                        className: element.className || '',
                                        id: element.id || '',
                                        xpath: includeDetails ? getElementXPath(element) : ''
                                    };
                                    
                                    colorAnalysis.contrastIssues.push(issue);
                                    
                                    // 高亮问题元素
                                    if (highlightIssues) {
                                        element.style.outline = `2px solid ${contrast < 3 ? '#dc3545' : '#ffc107'}`;
                                        element.style.outlineOffset = '1px';
                                        element.classList.add('colorconvert-issue-highlight');
                                        element.setAttribute('data-contrast-issue', contrast.toFixed(2));
                                    }
                                }
                            }
                        } catch (e) {
                            // 忽略无法获取样式的元素
                        }
                    });
                    
                    // 获取使用最多的颜色
                    const sortedColors = Array.from(colors.entries())
                        .sort(([,a], [,b]) => b - a)
                        .slice(0, 12);
                    
                    colorAnalysis.colorCount = colors.size;
                    colorAnalysis.dominantColors = sortedColors.map(([color, count]) => ({
                        color,
                        count
                    }));
                    
                    return colorAnalysis;
                },
                args: [includeDetails, highlightIssues]
            });
            
            // 恢复按钮状态
            btn.innerHTML = originalText;
            btn.disabled = false;
            
            this.analysisData = results[0].result;
            this.displayAnalysisResults();
            this.showToast('Page analysis completed', 'success');
        } catch (error) {
            console.error('Analysis error:', error);
            
            // 恢复按钮状态
            const btn = document.getElementById('analyze-page-btn');
            btn.innerHTML = '🔍 Analyze Current Page';
            btn.disabled = false;
            
            this.showToast('Failed to analyze page', 'error');
        }
    }
    
    // 显示分析结果
    displayAnalysisResults() {
        if (!this.analysisData) return;
        
        // 更新统计信息
        document.querySelector('#color-count span').textContent = this.analysisData.colorCount;
        document.querySelector('#contrast-issues span').textContent = this.analysisData.contrastIssues.length;
        
        // 显示主要颜色
        const dominantColorsContainer = document.getElementById('dominant-colors');
        dominantColorsContainer.innerHTML = '';
        
        this.analysisData.dominantColors.forEach(({ color, count }) => {
            const formats = ColorUtils.convertToAllFormats(color);
            if (formats) {
                const colorDiv = document.createElement('div');
                colorDiv.className = 'dominant-color';
                colorDiv.innerHTML = `
                    <div class="dominant-color-swatch" style="background: ${formats.hex};"></div>
                    <div class="dominant-color-info">
                        <div>${formats.hex}</div>
                        <div>Used ${count}x</div>
                    </div>
                `;
                
                colorDiv.addEventListener('click', () => {
                    this.updateColor(formats.hex);
                    this.switchTab('picker');
                });
                
                dominantColorsContainer.appendChild(colorDiv);
            }
        });
        
        // 显示无障碍报告
        this.displayAccessibilityReport();
    }
    
    
    // 显示无障碍报告
    displayAccessibilityReport() {
        if (!this.analysisData) return;
        
        const issues = this.analysisData.contrastIssues;
        const passCount = this.analysisData.totalElements - issues.length;
        const failIssues = issues.filter(issue => issue.severity === 'fail');
        const warningIssues = issues.filter(issue => issue.severity === 'warning');
        
        // 更新摘要
        const summaryContainer = document.getElementById('accessibility-summary');
        summaryContainer.innerHTML = `
            <div class="accessibility-stat">
                <span class="stat-label">Total Elements:</span>
                <span class="stat-value">${this.analysisData.totalElements}</span>
            </div>
            <div class="accessibility-stat">
                <span class="stat-label">Unique Colors:</span>
                <span class="stat-value">${this.analysisData.colorCount}</span>
            </div>
            <div class="accessibility-stat">
                <span class="stat-label">Critical Issues:</span>
                <span class="stat-value ${failIssues.length > 0 ? 'fail' : 'pass'}">${failIssues.length}</span>
            </div>
            <div class="accessibility-stat">
                <span class="stat-label">Warnings:</span>
                <span class="stat-value ${warningIssues.length > 0 ? 'warning' : 'pass'}">${warningIssues.length}</span>
            </div>
            <div class="accessibility-stat">
                <span class="stat-label">WCAG Score:</span>
                <span class="stat-value ${failIssues.length === 0 ? 'pass' : 'fail'}">
                    ${failIssues.length === 0 ? 'PASS' : 'FAIL'}
                </span>
            </div>
        `;
        
        // 显示问题列表
        const issuesContainer = document.getElementById('contrast-issues-list');
        issuesContainer.innerHTML = '';
        
        if (issues.length === 0) {
            issuesContainer.innerHTML = `
                <div class="no-issues">
                    <div style="text-align: center; padding: 20px; color: #28a745;">
                        <span style="font-size: 24px;">✅</span>
                        <div style="margin-top: 8px; font-weight: 500;">No accessibility issues found!</div>
                        <div style="font-size: 12px; color: #666; margin-top: 4px;">All text meets WCAG contrast requirements</div>
                    </div>
                </div>
            `;
            return;
        }
        
        issues.forEach((issue, index) => {
            if (index >= 15) return; // 限制显示数量
            
            const issueDiv = document.createElement('div');
            issueDiv.className = 'issue-item detailed';
            
            const wcagLevel = parseFloat(issue.contrast) >= 4.5 ? 'AA' : 
                             parseFloat(issue.contrast) >= 3 ? 'AA Large' : 'FAIL';
            
            issueDiv.innerHTML = `
                <div class="issue-severity ${issue.severity}"></div>
                <div class="issue-info">
                    <div class="issue-header">
                        <strong>${issue.element.toUpperCase()}</strong>
                        <span class="contrast-ratio">${issue.contrast}:1 (${wcagLevel})</span>
                    </div>
                    <div class="issue-colors">
                        <div class="color-sample" style="background: ${issue.textColor}; border: 1px solid #ccc;" title="Text color"></div>
                        <span style="margin: 0 8px; color: #666;">on</span>
                        <div class="color-sample" style="background: ${issue.backgroundColor}; border: 1px solid #ccc;" title="Background color"></div>
                    </div>
                    <div class="issue-text">
                        <strong>Text:</strong> "${issue.textContent}"
                    </div>
                    ${issue.id ? `<div class="issue-selector"><strong>ID:</strong> #${issue.id}</div>` : ''}
                    ${issue.className ? `<div class="issue-selector"><strong>Class:</strong> .${issue.className.split(' ').join(' .')}</div>` : ''}
                    ${issue.xpath ? `<div class="issue-xpath"><strong>XPath:</strong> <code>${issue.xpath}</code></div>` : ''}
                </div>
            `;
            
            issuesContainer.appendChild(issueDiv);
        });
        
        if (issues.length > 15) {
            const moreDiv = document.createElement('div');
            moreDiv.className = 'issue-item';
            moreDiv.innerHTML = `
                <div class="issue-info" style="text-align: center; color: #666; font-style: italic;">
                    ... and ${issues.length - 15} more issues
                </div>
            `;
            issuesContainer.appendChild(moreDiv);
        }
        
        // 添加清除高亮按钮
        if (document.getElementById('highlight-issues').checked) {
            const clearBtn = document.createElement('button');
            clearBtn.className = 'action-btn';
            clearBtn.innerHTML = '🗑️ Clear Highlights';
            clearBtn.style.marginTop = '12px';
            clearBtn.style.width = '100%';
            clearBtn.addEventListener('click', () => {
                this.clearPageHighlights();
            });
            issuesContainer.appendChild(clearBtn);
        }
    }
    
    // 清除页面高亮
    async clearPageHighlights() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: () => {
                    // 移除所有高亮
                    const highlightedElements = document.querySelectorAll('.colorconvert-issue-highlight');
                    highlightedElements.forEach(element => {
                        element.style.outline = '';
                        element.style.outlineOffset = '';
                        element.classList.remove('colorconvert-issue-highlight');
                        element.removeAttribute('data-contrast-issue');
                    });
                }
            });
            
            this.showToast('Page highlights cleared', 'info');
        } catch (error) {
            console.error('Failed to clear highlights:', error);
            this.showToast('Failed to clear highlights', 'error');
        }
    }
    
    // 导出分析报告
    exportAnalysis() {
        if (!this.analysisData) {
            this.showToast('No analysis data to export', 'warning');
            return;
        }
        
        const report = {
            url: this.analysisData.url || window.location.href,
            timestamp: this.analysisData.timestamp || new Date().toISOString(),
            summary: {
                totalElements: this.analysisData.totalElements,
                uniqueColors: this.analysisData.colorCount,
                totalIssues: this.analysisData.contrastIssues.length,
                criticalIssues: this.analysisData.contrastIssues.filter(i => i.severity === 'fail').length,
                warnings: this.analysisData.contrastIssues.filter(i => i.severity === 'warning').length
            },
            dominantColors: this.analysisData.dominantColors,
            accessibilityIssues: this.analysisData.contrastIssues.map(issue => ({
                element: issue.element,
                textColor: issue.textColor,
                backgroundColor: issue.backgroundColor,
                contrast: issue.contrast,
                severity: issue.severity,
                textContent: issue.textContent,
                selector: issue.id ? `#${issue.id}` : (issue.className ? `.${issue.className.split(' ').join('.')}` : ''),
                xpath: issue.xpath || ''
            }))
        };
        
        this.downloadFile(
            JSON.stringify(report, null, 2),
            `accessibility-report-${new Date().toISOString().slice(0, 10)}.json`,
            'application/json'
        );
        
        this.showToast('Detailed analysis report exported', 'success');
    }
    
    // 添加到最近颜色
    addToRecentColors(color) {
        const formats = ColorUtils.convertToAllFormats(color);
        if (!formats) return;
        
        const hex = formats.hex;
        
        // 移除重复的颜色
        this.recentColors = this.recentColors.filter(c => c !== hex);
        
        // 添加到开头
        this.recentColors.unshift(hex);
        
        // 限制数量
        if (this.recentColors.length > this.settings.maxRecentColors) {
            this.recentColors = this.recentColors.slice(0, this.settings.maxRecentColors);
        }
        
        this.saveStorage();
        this.loadRecentColors();
    }
    
    // 加载最近颜色
    loadRecentColors() {
        const container = document.getElementById('recent-colors');
        container.innerHTML = '';
        
        if (!this.recentColors || this.recentColors.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; color: #999; font-size: 12px; padding: 16px 0;">
                    No recent colors yet.<br>
                    <span style="font-size: 11px;">Colors will appear here when you pick or use them.</span>
                </div>
            `;
            return;
        }
        
        this.recentColors.forEach(color => {
            const colorDiv = document.createElement('div');
            colorDiv.className = 'recent-color';
            colorDiv.style.backgroundColor = color;
            colorDiv.dataset.color = color;
            colorDiv.title = `Click to use ${color}`;
            
            colorDiv.addEventListener('click', () => {
                this.updateColor(color);
                this.showToast(`Applied color: ${color}`, 'success');
            });
            
            container.appendChild(colorDiv);
        });
    }
    
    // 加载已保存的调色板
    loadSavedPalettes() {
        const container = document.getElementById('palette-list');
        container.innerHTML = '';
        
        if (this.savedPalettes.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">No saved palettes</div>';
            return;
        }
        
        this.savedPalettes.forEach(palette => {
            const paletteDiv = document.createElement('div');
            paletteDiv.className = 'saved-palette';
            
            const previewColors = palette.colors.slice(0, 5).map(color => 
                `<div class="palette-preview-color" style="background: ${color};"></div>`
            ).join('');
            
            paletteDiv.innerHTML = `
                <div class="palette-preview">${previewColors}</div>
                <div class="palette-name">${palette.name}</div>
                <button class="palette-delete" data-id="${palette.id}">🗑️</button>
            `;
            
            paletteDiv.addEventListener('click', (e) => {
                if (!e.target.classList.contains('palette-delete')) {
                    this.displayPalette(palette.colors);
                }
            });
            
            paletteDiv.querySelector('.palette-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                this.deletePalette(palette.id);
            });
            
            container.appendChild(paletteDiv);
        });
    }
    
    // 删除调色板
    deletePalette(id) {
        this.savedPalettes = this.savedPalettes.filter(p => p.id !== id);
        this.saveStorage();
        this.loadSavedPalettes();
        this.showToast('Palette deleted', 'info');
    }
    
    // 复制到剪贴板
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copied to clipboard', 'success');
        } catch (error) {
            // 降级方案
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast('Copied to clipboard', 'success');
        }
    }
    
    // 下载文件
    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        
        URL.revokeObjectURL(url);
    }
    
    // 显示模态框
    showModal() {
        const modal = document.getElementById('color-modal');
        modal.classList.add('active');
        
        // 添加关闭事件
        const closeBtn = modal.querySelector('.close-btn');
        const closeHandler = () => {
            this.hideModal();
            closeBtn.removeEventListener('click', closeHandler);
            modal.removeEventListener('click', outsideClickHandler);
        };
        
        const outsideClickHandler = (e) => {
            if (e.target === modal) {
                this.hideModal();
                closeBtn.removeEventListener('click', closeHandler);
                modal.removeEventListener('click', outsideClickHandler);
            }
        };
        
        closeBtn.addEventListener('click', closeHandler);
        modal.addEventListener('click', outsideClickHandler);
    }
    
    // 隐藏模态框
    hideModal() {
        const modal = document.getElementById('color-modal');
        modal.classList.remove('active');
    }
    
    // 显示Toast消息
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        // 显示动画
        setTimeout(() => toast.classList.add('show'), 100);
        
        // 自动隐藏
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.remove();
                }
            }, 300);
        }, 3000);
    }
    
    // 打开设置
    openSettings() {
        chrome.runtime.openOptionsPage();
    }
    
    // 显示帮助
    showHelp() {
        const modal = document.getElementById('color-modal');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div class="color-details">
                <h3>ColorConvert Chrome Extension</h3>
                <p>Professional color tools for designers and developers.</p>
                
                <h4>Features:</h4>
                <ul>
                    <li><strong>Color Picker:</strong> Pick colors from any webpage</li>
                    <li><strong>Color Converter:</strong> Convert between different color formats</li>
                    <li><strong>Palette Generator:</strong> Create color palettes from pages or harmony rules</li>
                    <li><strong>Page Analyzer:</strong> Analyze colors and accessibility</li>
                </ul>
                
                <h4>Keyboard Shortcuts:</h4>
                <ul>
                    <li><strong>Ctrl+Shift+P:</strong> Pick color from page</li>
                    <li><strong>Ctrl+Shift+A:</strong> Analyze page colors</li>
                    <li><strong>Ctrl+Shift+C:</strong> Check accessibility</li>
                </ul>
                
                <h4>Right-click Menu:</h4>
                <p>Right-click on any page to access ColorConvert tools quickly.</p>
                
                <p style="margin-top: 20px;">
                    <a href="https://colorconvert.net" target="_blank">Visit ColorConvert.net</a>
                    for more color tools and resources.
                </p>
            </div>
        `;
        
        this.showModal();
    }
}

// 检查是否为受限URL（独立函数）
function isRestrictedUrl(url) {
    if (!url) return true;
    
    const restrictedPatterns = [
        /^chrome:\/\//,           // Chrome内部页面
        /^chrome-extension:\/\//, // 扩展页面
        /^edge:\/\//,            // Edge内部页面
        /^about:/,               // Firefox about页面
        /^moz-extension:\/\//,   // Firefox扩展页面
        /^extension:\/\//,       // 其他扩展页面
        /^file:\/\//,            // 本地文件
        /chrome\.google\.com\/webstore/, // Chrome网上应用店
        /addons\.mozilla\.org/,  // Firefox附加组件网站
    ];
    
    return restrictedPatterns.some(pattern => pattern.test(url));
}

// 初始化扩展
document.addEventListener('DOMContentLoaded', () => {
    new ColorConvertPopup();
});