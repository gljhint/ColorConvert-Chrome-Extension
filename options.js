// ColorConvert Chrome Extension - Options Page Script

class OptionsManager {
    constructor() {
        this.defaultSettings = {
            // General Settings
            defaultFormat: 'hex',
            colorPrecision: 2,
            uppercaseHex: true,
            cssFormat: true,
            
            // Picker Settings
            enableHotkeys: true,
            showPreview: true,
            highlightElements: true,
            pickerAutoCopy: 'default',
            
            // History & Storage
            maxRecentColors: 20,
            maxSavedPalettes: 20,
            autoSavePickedColors: true,
            
            // Analyzer Settings
            maxElementsAnalyze: 1000,
            contrastThreshold: 4.5,
            includePseudoElements: false,
            showElementInfo: true,
            
            // Notifications & UI
            enableNotifications: true,
            enableRightClick: true,
            enableToasts: true,
            toastDuration: 3000,
            
            // Advanced Settings
            debugMode: false,
            performanceMode: false,
            colorSimilarityThreshold: 5,
            experimentalFeatures: false
        };
        
        this.currentSettings = { ...this.defaultSettings };
        this.init();
    }
    
    async init() {
        await this.loadSettings();
        this.bindEvents();
        this.updateUI();
        this.showLoadingComplete();
    }
    
    // 加载设置
    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get(['settings']);
            if (result.settings) {
                this.currentSettings = { ...this.defaultSettings, ...result.settings };
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
            this.showError('Failed to load settings');
        }
    }
    
    // 保存设置
    async saveSettings() {
        try {
            await chrome.storage.sync.set({ settings: this.currentSettings });
            this.showSuccess('Settings saved successfully!');
        } catch (error) {
            console.error('Failed to save settings:', error);
            this.showError('Failed to save settings');
        }
    }
    
    // 绑定事件
    bindEvents() {
        // 保存设置按钮
        document.getElementById('save-settings-btn').addEventListener('click', () => {
            this.collectSettings();
            this.saveSettings();
        });
        
        // 重置设置按钮
        document.getElementById('reset-settings-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
                this.resetSettings();
            }
        });
        
        // 导出设置按钮
        document.getElementById('export-settings-btn').addEventListener('click', () => {
            this.exportSettings();
        });
        
        // 导入设置按钮
        document.getElementById('import-settings-btn').addEventListener('click', () => {
            document.getElementById('file-import').click();
        });
        
        // 文件导入
        document.getElementById('file-import').addEventListener('change', (e) => {
            this.importSettings(e.target.files[0]);
        });
        
        // 清除历史记录
        document.getElementById('clear-history-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all color history? This cannot be undone.')) {
                this.clearColorHistory();
            }
        });
        
        // 清除调色板
        document.getElementById('clear-palettes-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all saved palettes? This cannot be undone.')) {
                this.clearSavedPalettes();
            }
        });
        
        // 导出数据
        document.getElementById('export-data-btn').addEventListener('click', () => {
            this.exportUserData();
        });
        
        // 导入数据
        document.getElementById('import-data-btn').addEventListener('click', () => {
            document.getElementById('file-import').click();
        });
        
        // 范围滑块更新
        document.getElementById('color-similarity-threshold').addEventListener('input', (e) => {
            document.querySelector('.range-value').textContent = e.target.value;
        });
        
        // 实时设置更新
        const inputs = document.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                this.collectSettings();
                // 自动保存某些设置
                if (input.id === 'enable-hotkeys' || input.id === 'enable-right-click') {
                    this.saveSettings();
                }
            });
        });
    }
    
    // 更新UI显示
    updateUI() {
        // General Settings
        document.getElementById('default-format').value = this.currentSettings.defaultFormat;
        document.getElementById('color-precision').value = this.currentSettings.colorPrecision;
        document.getElementById('uppercase-hex').checked = this.currentSettings.uppercaseHex;
        document.getElementById('css-format').checked = this.currentSettings.cssFormat;
        
        // Picker Settings
        document.getElementById('enable-hotkeys').checked = this.currentSettings.enableHotkeys;
        document.getElementById('show-preview').checked = this.currentSettings.showPreview;
        document.getElementById('highlight-elements').checked = this.currentSettings.highlightElements;
        document.getElementById('picker-auto-copy').value = this.currentSettings.pickerAutoCopy;
        
        // History & Storage
        document.getElementById('max-recent-colors').value = this.currentSettings.maxRecentColors;
        document.getElementById('max-saved-palettes').value = this.currentSettings.maxSavedPalettes;
        document.getElementById('auto-save-picked').checked = this.currentSettings.autoSavePickedColors;
        
        // Analyzer Settings
        document.getElementById('max-elements-analyze').value = this.currentSettings.maxElementsAnalyze;
        document.getElementById('contrast-threshold').value = this.currentSettings.contrastThreshold;
        document.getElementById('include-pseudo-elements').checked = this.currentSettings.includePseudoElements;
        document.getElementById('show-element-info').checked = this.currentSettings.showElementInfo;
        
        // Notifications & UI
        document.getElementById('enable-notifications').checked = this.currentSettings.enableNotifications;
        document.getElementById('enable-right-click').checked = this.currentSettings.enableRightClick;
        document.getElementById('enable-toasts').checked = this.currentSettings.enableToasts;
        document.getElementById('toast-duration').value = this.currentSettings.toastDuration;
        
        // Advanced Settings
        document.getElementById('debug-mode').checked = this.currentSettings.debugMode;
        document.getElementById('performance-mode').checked = this.currentSettings.performanceMode;
        document.getElementById('color-similarity-threshold').value = this.currentSettings.colorSimilarityThreshold;
        document.getElementById('experimental-features').checked = this.currentSettings.experimentalFeatures;
        
        // 更新范围滑块显示
        document.querySelector('.range-value').textContent = this.currentSettings.colorSimilarityThreshold;
    }
    
    // 收集设置
    collectSettings() {
        // General Settings
        this.currentSettings.defaultFormat = document.getElementById('default-format').value;
        this.currentSettings.colorPrecision = parseInt(document.getElementById('color-precision').value);
        this.currentSettings.uppercaseHex = document.getElementById('uppercase-hex').checked;
        this.currentSettings.cssFormat = document.getElementById('css-format').checked;
        
        // Picker Settings
        this.currentSettings.enableHotkeys = document.getElementById('enable-hotkeys').checked;
        this.currentSettings.showPreview = document.getElementById('show-preview').checked;
        this.currentSettings.highlightElements = document.getElementById('highlight-elements').checked;
        this.currentSettings.pickerAutoCopy = document.getElementById('picker-auto-copy').value;
        
        // History & Storage
        this.currentSettings.maxRecentColors = parseInt(document.getElementById('max-recent-colors').value);
        this.currentSettings.maxSavedPalettes = parseInt(document.getElementById('max-saved-palettes').value);
        this.currentSettings.autoSavePickedColors = document.getElementById('auto-save-picked').checked;
        
        // Analyzer Settings
        this.currentSettings.maxElementsAnalyze = parseInt(document.getElementById('max-elements-analyze').value);
        this.currentSettings.contrastThreshold = parseFloat(document.getElementById('contrast-threshold').value);
        this.currentSettings.includePseudoElements = document.getElementById('include-pseudo-elements').checked;
        this.currentSettings.showElementInfo = document.getElementById('show-element-info').checked;
        
        // Notifications & UI
        this.currentSettings.enableNotifications = document.getElementById('enable-notifications').checked;
        this.currentSettings.enableRightClick = document.getElementById('enable-right-click').checked;
        this.currentSettings.enableToasts = document.getElementById('enable-toasts').checked;
        this.currentSettings.toastDuration = parseInt(document.getElementById('toast-duration').value);
        
        // Advanced Settings
        this.currentSettings.debugMode = document.getElementById('debug-mode').checked;
        this.currentSettings.performanceMode = document.getElementById('performance-mode').checked;
        this.currentSettings.colorSimilarityThreshold = parseInt(document.getElementById('color-similarity-threshold').value);
        this.currentSettings.experimentalFeatures = document.getElementById('experimental-features').checked;
    }
    
    // 重置设置
    async resetSettings() {
        this.currentSettings = { ...this.defaultSettings };
        this.updateUI();
        await this.saveSettings();
        this.showSuccess('Settings reset to defaults!');
    }
    
    // 导出设置
    exportSettings() {
        const settingsData = {
            version: '1.0.0',
            type: 'settings',
            timestamp: new Date().toISOString(),
            settings: this.currentSettings
        };
        
        this.downloadFile(
            JSON.stringify(settingsData, null, 2),
            'colorconvert-settings.json',
            'application/json'
        );
        
        this.showSuccess('Settings exported successfully!');
    }
    
    // 导入设置
    async importSettings(file) {
        if (!file) return;
        
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            if (data.type === 'settings' && data.settings) {
                // 验证设置
                const validSettings = this.validateSettings(data.settings);
                if (validSettings) {
                    this.currentSettings = { ...this.defaultSettings, ...validSettings };
                    this.updateUI();
                    await this.saveSettings();
                    this.showSuccess('Settings imported successfully!');
                } else {
                    this.showError('Invalid settings file format');
                }
            } else if (data.type === 'userdata') {
                // 导入用户数据
                await this.importUserData(data);
            } else {
                this.showError('Invalid file format');
            }
        } catch (error) {
            console.error('Import error:', error);
            this.showError('Failed to import settings: Invalid file format');
        }
        
        // 清除文件选择
        document.getElementById('file-import').value = '';
    }
    
    // 验证设置
    validateSettings(settings) {
        const validKeys = Object.keys(this.defaultSettings);
        const filteredSettings = {};
        
        for (const key of validKeys) {
            if (settings.hasOwnProperty(key)) {
                filteredSettings[key] = settings[key];
            }
        }
        
        return Object.keys(filteredSettings).length > 0 ? filteredSettings : null;
    }
    
    // 清除颜色历史
    async clearColorHistory() {
        try {
            await chrome.storage.sync.remove(['recentColors']);
            this.showSuccess('Color history cleared!');
        } catch (error) {
            console.error('Failed to clear history:', error);
            this.showError('Failed to clear history');
        }
    }
    
    // 清除保存的调色板
    async clearSavedPalettes() {
        try {
            await chrome.storage.sync.remove(['savedPalettes']);
            this.showSuccess('Saved palettes cleared!');
        } catch (error) {
            console.error('Failed to clear palettes:', error);
            this.showError('Failed to clear palettes');
        }
    }
    
    // 导出用户数据
    async exportUserData() {
        try {
            const result = await chrome.storage.sync.get([
                'settings', 'recentColors', 'savedPalettes'
            ]);
            
            const userData = {
                version: '1.0.0',
                type: 'userdata',
                timestamp: new Date().toISOString(),
                settings: result.settings || this.currentSettings,
                recentColors: result.recentColors || [],
                savedPalettes: result.savedPalettes || []
            };
            
            this.downloadFile(
                JSON.stringify(userData, null, 2),
                'colorconvert-data.json',
                'application/json'
            );
            
            this.showSuccess('User data exported successfully!');
        } catch (error) {
            console.error('Export error:', error);
            this.showError('Failed to export user data');
        }
    }
    
    // 导入用户数据
    async importUserData(data) {
        try {
            const updates = {};
            
            if (data.settings) {
                const validSettings = this.validateSettings(data.settings);
                if (validSettings) {
                    updates.settings = { ...this.defaultSettings, ...validSettings };
                    this.currentSettings = updates.settings;
                    this.updateUI();
                }
            }
            
            if (data.recentColors && Array.isArray(data.recentColors)) {
                updates.recentColors = data.recentColors.slice(0, this.currentSettings.maxRecentColors);
            }
            
            if (data.savedPalettes && Array.isArray(data.savedPalettes)) {
                updates.savedPalettes = data.savedPalettes.slice(0, this.currentSettings.maxSavedPalettes);
            }
            
            if (Object.keys(updates).length > 0) {
                await chrome.storage.sync.set(updates);
                this.showSuccess('User data imported successfully!');
            } else {
                this.showError('No valid data found in file');
            }
        } catch (error) {
            console.error('Import user data error:', error);
            this.showError('Failed to import user data');
        }
    }
    
    // 下载文件
    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }
    
    // 显示成功消息
    showSuccess(message) {
        const successElement = document.getElementById('success-message');
        successElement.textContent = message;
        successElement.classList.add('show');
        
        setTimeout(() => {
            successElement.classList.remove('show');
        }, 3000);
    }
    
    // 显示错误消息
    showError(message) {
        const successElement = document.getElementById('success-message');
        successElement.textContent = message;
        successElement.style.background = '#ef4444';
        successElement.classList.add('show');
        
        setTimeout(() => {
            successElement.classList.remove('show');
            successElement.style.background = '#10b981';
        }, 4000);
    }
    
    // 显示加载完成
    showLoadingComplete() {
        // 移除加载状态
        document.querySelectorAll('.loading').forEach(el => {
            el.classList.remove('loading');
        });
        
        // 添加淡入动画
        document.querySelectorAll('.settings-section').forEach((section, index) => {
            section.style.animationDelay = `${index * 0.1}s`;
        });
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
    
    // 添加一些交互效果
    addInteractiveEffects();
});

// 添加交互效果
function addInteractiveEffects() {
    // 为按钮添加点击效果
    document.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', function(e) {
            // 创建涟漪效果
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s ease-out;
                pointer-events: none;
            `;
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    });
    
    // 添加表单验证
    document.querySelectorAll('input[type="number"]').forEach(input => {
        input.addEventListener('blur', function() {
            const min = parseInt(this.min);
            const max = parseInt(this.max);
            const value = parseInt(this.value);
            
            if (value < min) {
                this.value = min;
                this.style.borderColor = '#ef4444';
                setTimeout(() => {
                    this.style.borderColor = '';
                }, 2000);
            } else if (value > max) {
                this.value = max;
                this.style.borderColor = '#ef4444';
                setTimeout(() => {
                    this.style.borderColor = '';
                }, 2000);
            }
        });
    });
}

// 添加涟漪动画CSS
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(rippleStyle);