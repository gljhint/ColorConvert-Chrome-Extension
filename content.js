// ColorConvert Chrome Extension - Content Script

// 防止重复注入
if (window.colorConvertExtensionLoaded) {
    return;
}
window.colorConvertExtensionLoaded = true;

class ColorConvertContent {
    constructor() {
        this.isPickerActive = false;
        this.pickerOverlay = null;
        this.pickerPreview = null;
        this.highlightedElement = null;
        
        this.init();
    }
    
    init() {
        this.bindKeyboardShortcuts();
        this.bindMessageListener();
        this.injectStyles();
    }
    
    // 注入样式
    injectStyles() {
        const styles = `
            .colorconvert-picker-overlay {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                height: 100% !important;
                background: rgba(0, 0, 0, 0.1) !important;
                z-index: 2147483647 !important;
                cursor: crosshair !important;
                pointer-events: all !important;
            }
            
            .colorconvert-picker-preview {
                position: fixed !important;
                top: 20px !important;
                right: 20px !important;
                width: 250px !important;
                min-height: 140px !important;
                background: white !important;
                border: 2px solid #333 !important;
                border-radius: 8px !important;
                padding: 12px !important;
                z-index: 2147483648 !important;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3) !important;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                font-size: 12px !important;
                color: #333 !important;
                pointer-events: none !important;
            }
            
            .colorconvert-picker-header {
                font-weight: 600 !important;
                margin-bottom: 10px !important;
                padding-bottom: 8px !important;
                border-bottom: 1px solid #eee !important;
                display: flex !important;
                align-items: center !important;
                gap: 8px !important;
            }
            
            .colorconvert-color-samples {
                display: flex !important;
                gap: 10px !important;
                margin-bottom: 10px !important;
            }
            
            .colorconvert-color-sample {
                width: 40px !important;
                height: 40px !important;
                border: 2px solid #ddd !important;
                border-radius: 6px !important;
                position: relative !important;
                background-image: 
                    linear-gradient(45deg, #f0f0f0 25%, transparent 25%), 
                    linear-gradient(-45deg, #f0f0f0 25%, transparent 25%), 
                    linear-gradient(45deg, transparent 75%, #f0f0f0 75%), 
                    linear-gradient(-45deg, transparent 75%, #f0f0f0 75%) !important;
                background-size: 8px 8px !important;
                background-position: 0 0, 0 4px, 4px -4px, -4px 0px !important;
            }
            
            .colorconvert-color-sample::after {
                content: '' !important;
                position: absolute !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                border-radius: 4px !important;
            }
            
            .colorconvert-color-info {
                font-size: 11px !important;
                line-height: 1.3 !important;
                margin-bottom: 4px !important;
            }
            
            .colorconvert-color-value {
                font-family: 'Courier New', monospace !important;
                font-weight: 600 !important;
                color: #2563eb !important;
            }
            
            .colorconvert-instructions {
                font-size: 10px !important;
                color: #666 !important;
                text-align: center !important;
                padding: 6px !important;
                background: #f8f9fa !important;
                border-radius: 4px !important;
                margin-top: 8px !important;
            }
            
            .colorconvert-element-highlight {
                outline: 2px solid #2563eb !important;
                outline-offset: 2px !important;
                background: rgba(37, 99, 235, 0.1) !important;
            }
            
            .colorconvert-toast {
                position: fixed !important;
                top: 20px !important;
                left: 50% !important;
                transform: translateX(-50%) !important;
                background: #333 !important;
                color: white !important;
                padding: 12px 20px !important;
                border-radius: 6px !important;
                z-index: 2147483649 !important;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                font-size: 14px !important;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
                opacity: 0 !important;
                transition: all 0.3s ease !important;
                pointer-events: none !important;
            }
            
            .colorconvert-toast.show {
                opacity: 1 !important;
                transform: translateX(-50%) translateY(0) !important;
            }
            
            .colorconvert-toast.success {
                background: #10b981 !important;
            }
            
            .colorconvert-toast.error {
                background: #ef4444 !important;
            }
            
            .colorconvert-analysis-overlay {
                position: fixed !important;
                top: 20px !important;
                left: 20px !important;
                width: 300px !important;
                max-height: 400px !important;
                background: white !important;
                border: 2px solid #333 !important;
                border-radius: 8px !important;
                z-index: 2147483647 !important;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3) !important;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                font-size: 12px !important;
                overflow: hidden !important;
            }
            
            .colorconvert-analysis-header {
                padding: 12px !important;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                color: white !important;
                font-weight: 600 !important;
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
            }
            
            .colorconvert-analysis-content {
                padding: 12px !important;
                max-height: 320px !important;
                overflow-y: auto !important;
            }
            
            .colorconvert-close-btn {
                background: rgba(255,255,255,0.2) !important;
                border: none !important;
                color: white !important;
                width: 24px !important;
                height: 24px !important;
                border-radius: 50% !important;
                cursor: pointer !important;
                font-size: 16px !important;
                line-height: 1 !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
            }
            
            .colorconvert-close-btn:hover {
                background: rgba(255,255,255,0.3) !important;
            }
        `;
        
        const styleSheet = document.createElement('style');
        styleSheet.textContent = styles;
        document.head.appendChild(styleSheet);
    }
    
    // 绑定键盘快捷键
    bindKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+P - 激活颜色选择器
            if (e.ctrlKey && e.shiftKey && e.key === 'P') {
                e.preventDefault();
                this.activateColorPicker();
            }
            
            // Ctrl+Shift+A - 分析页面颜色
            if (e.ctrlKey && e.shiftKey && e.key === 'A') {
                e.preventDefault();
                this.analyzePageColors();
            }
            
            // Ctrl+Shift+C - 检查无障碍性
            if (e.ctrlKey && e.shiftKey && e.key === 'C') {
                e.preventDefault();
                this.checkAccessibility();
            }
            
            // ESC - 退出颜色选择器
            if (e.key === 'Escape' && this.isPickerActive) {
                e.preventDefault();
                this.deactivateColorPicker();
            }
        });
    }
    
    // 绑定消息监听器
    bindMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case 'ACTIVATE_COLOR_PICKER':
                    this.activateColorPicker();
                    break;
                case 'ANALYZE_PAGE_COLORS':
                    this.analyzePageColors();
                    break;
                case 'CHECK_ACCESSIBILITY':
                    this.checkAccessibility();
                    break;
                case 'CONVERT_SELECTED_COLOR':
                    this.convertSelectedColor(message.color);
                    break;
            }
        });
    }
    
    // 激活颜色选择器
    activateColorPicker() {
        if (this.isPickerActive) return;
        
        this.isPickerActive = true;
        
        // 创建覆盖层
        this.pickerOverlay = document.createElement('div');
        this.pickerOverlay.className = 'colorconvert-picker-overlay';
        
        // 创建预览框
        this.pickerPreview = document.createElement('div');
        this.pickerPreview.className = 'colorconvert-picker-preview';
        this.pickerPreview.innerHTML = `
            <div class="colorconvert-picker-header">
                🎨 ColorConvert Picker
            </div>
            <div class="colorconvert-color-samples">
                <div class="colorconvert-color-sample" id="text-color-sample"></div>
                <div class="colorconvert-color-sample" id="bg-color-sample"></div>
            </div>
            <div class="colorconvert-color-info">
                <div>Text: <span class="colorconvert-color-value" id="text-color-value">-</span></div>
                <div>Background: <span class="colorconvert-color-value" id="bg-color-value">-</span></div>
                <div>Element: <span id="element-tag">-</span></div>
            </div>
            <div class="colorconvert-instructions">
                Move mouse to inspect • Click to select • ESC to exit
            </div>
        `;
        
        document.body.appendChild(this.pickerOverlay);
        document.body.appendChild(this.pickerPreview);
        
        // 绑定鼠标事件
        this.pickerOverlay.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.pickerOverlay.addEventListener('click', this.handleColorPick.bind(this));
        
        this.showToast('Color picker activated. Move mouse to inspect colors.', 'success');
    }
    
    // 处理鼠标移动
    handleMouseMove(e) {
        const element = document.elementFromPoint(e.clientX, e.clientY);
        if (!element || element === this.pickerOverlay) return;
        
        // 高亮当前元素
        if (this.highlightedElement) {
            this.highlightedElement.classList.remove('colorconvert-element-highlight');
        }
        element.classList.add('colorconvert-element-highlight');
        this.highlightedElement = element;
        
        // 获取颜色信息
        const computedStyle = getComputedStyle(element);
        const textColor = computedStyle.color;
        const backgroundColor = computedStyle.backgroundColor;
        
        // 更新预览
        this.updateColorPreview(textColor, backgroundColor, element.tagName);
    }
    
    // 更新颜色预览
    updateColorPreview(textColor, bgColor, tagName) {
        const textSample = document.getElementById('text-color-sample');
        const bgSample = document.getElementById('bg-color-sample');
        const textValue = document.getElementById('text-color-value');
        const bgValue = document.getElementById('bg-color-value');
        const elementTag = document.getElementById('element-tag');
        
        if (textSample) {
            textSample.style.setProperty('background-color', textColor, 'important');
            textSample.title = textColor;
        }
        
        if (bgSample) {
            bgSample.style.setProperty('background-color', bgColor, 'important');
            bgSample.title = bgColor;
        }
        
        if (textValue) textValue.textContent = this.formatColor(textColor);
        if (bgValue) bgValue.textContent = this.formatColor(bgColor);
        if (elementTag) elementTag.textContent = tagName.toLowerCase();
    }
    
    // 处理颜色选择
    handleColorPick(e) {
        const element = document.elementFromPoint(e.clientX, e.clientY);
        if (!element || element === this.pickerOverlay) return;
        
        const computedStyle = getComputedStyle(element);
        const textColor = computedStyle.color;
        const backgroundColor = computedStyle.backgroundColor;
        
        // 选择更明显的颜色
        let selectedColor = backgroundColor;
        if (backgroundColor === 'rgba(0, 0, 0, 0)' || backgroundColor === 'transparent') {
            selectedColor = textColor;
        }
        
        // 发送选中的颜色到扩展
        chrome.runtime.sendMessage({
            type: 'COLOR_PICKED',
            data: {
                textColor: textColor,
                backgroundColor: backgroundColor,
                selectedColor: selectedColor,
                element: element.tagName,
                selector: this.getElementSelector(element)
            }
        });
        
        this.showToast(`Color picked: ${this.formatColor(selectedColor)}`, 'success');
        this.deactivateColorPicker();
    }
    
    // 取消激活颜色选择器
    deactivateColorPicker() {
        if (!this.isPickerActive) return;
        
        this.isPickerActive = false;
        
        if (this.pickerOverlay) {
            this.pickerOverlay.remove();
            this.pickerOverlay = null;
        }
        
        if (this.pickerPreview) {
            this.pickerPreview.remove();
            this.pickerPreview = null;
        }
        
        if (this.highlightedElement) {
            this.highlightedElement.classList.remove('colorconvert-element-highlight');
            this.highlightedElement = null;
        }
    }
    
    // 分析页面颜色
    analyzePageColors() {
        const colors = new Map();
        const elements = document.querySelectorAll('*');
        let elementCount = 0;
        
        elements.forEach((element, index) => {
            if (index > 2000) return; // 限制分析数量以提高性能
            
            const style = getComputedStyle(element);
            const textColor = style.color;
            const bgColor = style.backgroundColor;
            const borderColor = style.borderColor;
            
            elementCount++;
            
            // 收集颜色
            [textColor, bgColor, borderColor].forEach(color => {
                if (color && 
                    color !== 'rgba(0, 0, 0, 0)' && 
                    color !== 'transparent' &&
                    color !== 'rgba(0,0,0,0)') {
                    
                    const normalizedColor = this.normalizeColor(color);
                    if (normalizedColor) {
                        const count = colors.get(normalizedColor) || 0;
                        colors.set(normalizedColor, count + 1);
                    }
                }
            });
        });
        
        // 获取最常用的颜色
        const sortedColors = Array.from(colors.entries())
            .sort(([,a], [,b]) => b - a)
            .slice(0, 20);
        
        const analysisData = {
            totalElements: elementCount,
            uniqueColors: colors.size,
            dominantColors: sortedColors.map(([color, count]) => ({
                color: color,
                count: count,
                percentage: Math.round((count / elementCount) * 100)
            }))
        };
        
        this.showAnalysisResults(analysisData);
        
        // 发送数据到扩展
        chrome.runtime.sendMessage({
            type: 'PAGE_COLORS_ANALYZED',
            data: analysisData
        });
    }
    
    // 检查无障碍性
    checkAccessibility() {
        const issues = [];
        const elements = document.querySelectorAll('*');
        let checkedCount = 0;
        
        elements.forEach((element, index) => {
            if (index > 1000) return; // 限制检查数量
            
            const style = getComputedStyle(element);
            const textColor = style.color;
            const bgColor = style.backgroundColor;
            
            checkedCount++;
            
            if (textColor && bgColor && 
                textColor !== 'rgba(0, 0, 0, 0)' && 
                bgColor !== 'rgba(0, 0, 0, 0)' &&
                textColor !== bgColor) {
                
                const contrast = this.calculateContrast(textColor, bgColor);
                
                if (contrast < 4.5) {
                    issues.push({
                        element: element.tagName,
                        textColor: textColor,
                        backgroundColor: bgColor,
                        contrast: Math.round(contrast * 100) / 100,
                        level: contrast < 3 ? 'FAIL' : 'AA Large',
                        selector: this.getElementSelector(element)
                    });
                }
            }
        });
        
        const report = {
            totalChecked: checkedCount,
            issues: issues.slice(0, 50), // 限制问题数量
            summary: {
                pass: checkedCount - issues.length,
                fail: issues.filter(i => i.level === 'FAIL').length,
                warning: issues.filter(i => i.level === 'AA Large').length
            }
        };
        
        this.showAccessibilityReport(report);
        
        // 发送报告到扩展
        chrome.runtime.sendMessage({
            type: 'ACCESSIBILITY_CHECKED',
            data: report
        });
    }
    
    // 显示分析结果
    showAnalysisResults(data) {
        const overlay = document.createElement('div');
        overlay.className = 'colorconvert-analysis-overlay';
        
        const dominantColorsHtml = data.dominantColors.slice(0, 10).map(({ color, count, percentage }) => `
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                <div style="width: 20px; height: 20px; background: ${color}; border: 1px solid #ddd; border-radius: 3px;"></div>
                <div style="flex: 1; font-size: 11px;">
                    <div style="font-family: monospace; font-weight: 600;">${this.formatColor(color)}</div>
                    <div style="color: #666;">${count} uses (${percentage}%)</div>
                </div>
            </div>
        `).join('');
        
        overlay.innerHTML = `
            <div class="colorconvert-analysis-header">
                <span>🔍 Page Color Analysis</span>
                <button class="colorconvert-close-btn" onclick="this.closest('.colorconvert-analysis-overlay').remove()">×</button>
            </div>
            <div class="colorconvert-analysis-content">
                <div style="margin-bottom: 12px;">
                    <strong>Summary:</strong><br>
                    Elements analyzed: ${data.totalElements}<br>
                    Unique colors found: ${data.uniqueColors}
                </div>
                <div>
                    <strong>Most Used Colors:</strong><br>
                    ${dominantColorsHtml}
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // 自动移除
        setTimeout(() => {
            if (overlay.parentElement) {
                overlay.remove();
            }
        }, 15000);
    }
    
    // 显示无障碍报告
    showAccessibilityReport(report) {
        const overlay = document.createElement('div');
        overlay.className = 'colorconvert-analysis-overlay';
        
        const issuesHtml = report.issues.slice(0, 10).map(issue => `
            <div style="display: flex; align-items: flex-start; gap: 8px; margin-bottom: 8px; padding: 6px; background: #f8f9fa; border-radius: 4px;">
                <div style="width: 8px; height: 8px; border-radius: 50%; background: ${issue.level === 'FAIL' ? '#ef4444' : '#f59e0b'}; margin-top: 4px; flex-shrink: 0;"></div>
                <div style="flex: 1; font-size: 11px;">
                    <div style="font-weight: 600; margin-bottom: 2px;">${issue.element}</div>
                    <div style="color: #666; margin-bottom: 2px;">Contrast: ${issue.contrast}:1 (${issue.level})</div>
                    <div style="font-size: 10px; color: #888;">
                        Text: ${this.formatColor(issue.textColor)}<br>
                        Background: ${this.formatColor(issue.backgroundColor)}
                    </div>
                </div>
            </div>
        `).join('');
        
        overlay.innerHTML = `
            <div class="colorconvert-analysis-header">
                <span>♿ Accessibility Report</span>
                <button class="colorconvert-close-btn" onclick="this.closest('.colorconvert-analysis-overlay').remove()">×</button>
            </div>
            <div class="colorconvert-analysis-content">
                <div style="margin-bottom: 12px;">
                    <strong>Summary:</strong><br>
                    Elements checked: ${report.totalChecked}<br>
                    <span style="color: #10b981;">✓ Pass: ${report.summary.pass}</span><br>
                    <span style="color: #f59e0b;">⚠ Warning: ${report.summary.warning}</span><br>
                    <span style="color: #ef4444;">✗ Fail: ${report.summary.fail}</span>
                </div>
                <div>
                    <strong>Issues Found:</strong><br>
                    ${issuesHtml || '<div style="color: #10b981; text-align: center; padding: 20px;">🎉 No accessibility issues found!</div>'}
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // 自动移除
        setTimeout(() => {
            if (overlay.parentElement) {
                overlay.remove();
            }
        }, 20000);
    }
    
    // 转换选中的颜色
    convertSelectedColor(color) {
        const formats = this.convertToAllFormats(color);
        if (formats) {
            const overlay = document.createElement('div');
            overlay.className = 'colorconvert-analysis-overlay';
            overlay.style.width = '250px';
            
            overlay.innerHTML = `
                <div class="colorconvert-analysis-header">
                    <span>🔄 Color Conversion</span>
                    <button class="colorconvert-close-btn" onclick="this.closest('.colorconvert-analysis-overlay').remove()">×</button>
                </div>
                <div class="colorconvert-analysis-content">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
                        <div style="width: 40px; height: 40px; background: ${formats.hex}; border: 1px solid #ddd; border-radius: 6px;"></div>
                        <strong>Color Formats</strong>
                    </div>
                    <div style="font-family: monospace; font-size: 11px; line-height: 1.4;">
                        <div style="margin-bottom: 4px;"><strong>HEX:</strong> ${formats.hex}</div>
                        <div style="margin-bottom: 4px;"><strong>RGB:</strong> ${formats.rgb}</div>
                        <div style="margin-bottom: 4px;"><strong>HSL:</strong> ${formats.hsl}</div>
                        <div style="margin-bottom: 4px;"><strong>HSV:</strong> ${formats.hsv}</div>
                        <div style="margin-bottom: 4px;"><strong>CMYK:</strong> ${formats.cmyk}</div>
                    </div>
                </div>
            `;
            
            document.body.appendChild(overlay);
            
            setTimeout(() => {
                if (overlay.parentElement) {
                    overlay.remove();
                }
            }, 10000);
        }
    }
    
    // 工具函数
    formatColor(color) {
        if (!color || color === 'rgba(0, 0, 0, 0)' || color === 'transparent') {
            return 'transparent';
        }
        
        // 尝试转换为HEX格式
        const hex = this.rgbToHex(color);
        return hex || color;
    }
    
    normalizeColor(color) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        
        try {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
            return `rgb(${r}, ${g}, ${b})`;
        } catch {
            return null;
        }
    }
    
    rgbToHex(color) {
        const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
        if (rgbMatch) {
            const [, r, g, b] = rgbMatch;
            const toHex = (n) => {
                const hex = parseInt(n).toString(16);
                return hex.length === 1 ? '0' + hex : hex;
            };
            return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
        }
        return null;
    }
    
    calculateContrast(color1, color2) {
        const getRgbValues = (color) => {
            const match = color.match(/\d+/g);
            return match ? match.map(Number) : [0, 0, 0];
        };
        
        const getLuminance = (r, g, b) => {
            const [rs, gs, bs] = [r, g, b].map(c => {
                c = c / 255;
                return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
        };
        
        const [r1, g1, b1] = getRgbValues(color1);
        const [r2, g2, b2] = getRgbValues(color2);
        
        const l1 = getLuminance(r1, g1, b1);
        const l2 = getLuminance(r2, g2, b2);
        
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        
        return (lighter + 0.05) / (darker + 0.05);
    }
    
    getElementSelector(element) {
        if (element.id) {
            return `#${element.id}`;
        }
        
        if (element.className) {
            const classes = element.className.split(' ').filter(cls => cls.trim());
            if (classes.length > 0) {
                return `${element.tagName.toLowerCase()}.${classes[0]}`;
            }
        }
        
        return element.tagName.toLowerCase();
    }
    
    convertToAllFormats(color) {
        try {
            // 基础的颜色转换 - 这里是简化版本
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
            
            const hex = this.rgbToHex(`rgb(${r}, ${g}, ${b})`);
            const hsl = this.rgbToHsl(r, g, b);
            const hsv = this.rgbToHsv(r, g, b);
            const cmyk = this.rgbToCmyk(r, g, b);
            
            return {
                hex: hex,
                rgb: `rgb(${r}, ${g}, ${b})`,
                hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
                hsv: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`,
                cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`
            };
        } catch {
            return null;
        }
    }
    
    rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        
        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        
        return {
            h: Math.round(h * 360),
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }
    
    rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const diff = max - min;
        
        let h = 0;
        const s = max === 0 ? 0 : diff / max;
        const v = max;
        
        if (diff !== 0) {
            switch (max) {
                case r: h = ((g - b) / diff + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / diff + 2) / 6; break;
                case b: h = ((r - g) / diff + 4) / 6; break;
            }
        }
        
        return {
            h: Math.round(h * 360),
            s: Math.round(s * 100),
            v: Math.round(v * 100)
        };
    }
    
    rgbToCmyk(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const k = 1 - Math.max(r, g, b);
        const c = k === 1 ? 0 : (1 - r - k) / (1 - k);
        const m = k === 1 ? 0 : (1 - g - k) / (1 - k);
        const y = k === 1 ? 0 : (1 - b - k) / (1 - k);
        
        return {
            c: Math.round(c * 100),
            m: Math.round(m * 100),
            y: Math.round(y * 100),
            k: Math.round(k * 100)
        };
    }
    
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `colorconvert-toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 100);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.remove();
                }
            }, 300);
        }, 3000);
    }
}

// 初始化content script
new ColorConvertContent();