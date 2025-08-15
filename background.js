// ColorConvert Chrome Extension Background Script

// 安装时创建右键菜单
chrome.runtime.onInstalled.addListener(() => {
  // 创建主菜单
  chrome.contextMenus.create({
    id: 'colorconvert-main',
    title: 'ColorConvert Tools',
    contexts: ['page', 'selection', 'image']
  });

  // 颜色选择器
  chrome.contextMenus.create({
    id: 'pick-color',
    parentId: 'colorconvert-main',
    title: '🎨 Pick Color from Page',
    contexts: ['page']
  });

  // 分析页面颜色
  chrome.contextMenus.create({
    id: 'analyze-colors',
    parentId: 'colorconvert-main',
    title: '🔍 Analyze Page Colors',
    contexts: ['page']
  });

  // 转换选中的颜色
  chrome.contextMenus.create({
    id: 'convert-selected',
    parentId: 'colorconvert-main',
    title: '🔄 Convert Selected Color',
    contexts: ['selection']
  });

  // 检查无障碍性
  chrome.contextMenus.create({
    id: 'check-accessibility',
    parentId: 'colorconvert-main',
    title: '♿ Check Accessibility',
    contexts: ['page']
  });

  // 生成调色板
  chrome.contextMenus.create({
    id: 'generate-palette',
    parentId: 'colorconvert-main',
    title: '🌈 Generate Palette',
    contexts: ['page']
  });

  // 导出颜色
  chrome.contextMenus.create({
    id: 'export-colors',
    parentId: 'colorconvert-main',
    title: '📤 Export Colors',
    contexts: ['page']
  });

  // 设置默认选项
  chrome.storage.sync.set({
    defaultFormat: 'hex',
    enableHotkeys: true,
    enableRightClick: true,
    enableNotifications: true,
    autoDetectColors: true,
    paletteSize: 5,
    contrastThreshold: 4.5
  });
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const tabId = tab.id;
  
  switch (info.menuItemId) {
    case 'pick-color':
      await activateColorPicker(tabId);
      break;
      
    case 'analyze-colors':
      await analyzePageColors(tabId);
      break;
      
    case 'convert-selected':
      await convertSelectedColor(tabId, info.selectionText);
      break;
      
    case 'check-accessibility':
      await checkAccessibility(tabId);
      break;
      
    case 'generate-palette':
      await generatePalette(tabId);
      break;
      
    case 'export-colors':
      await exportColors(tabId);
      break;
  }
});

// 处理快捷键
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  switch (command) {
    case 'pick-color':
      await activateColorPicker(tab.id);
      break;
      
    case 'analyze-colors':
      await analyzePageColors(tab.id);
      break;
      
    case 'check-accessibility':
      await checkAccessibility(tab.id);
      break;
  }
});

// 激活颜色选择器
async function activateColorPicker(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    
    // 检查是否为受限页面
    if (isRestrictedUrl(tab.url)) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'ColorConvert',
        message: 'Cannot pick colors on this page (browser restrictions)'
      });
      return;
    }
    
    // 首先尝试使用EyeDropper API
    await chrome.scripting.executeScript({
      target: { tabId },
      function: async () => {
        if ('EyeDropper' in window) {
          try {
            const eyeDropper = new EyeDropper();
            const result = await eyeDropper.open();
            
            // 存储选中的颜色
            chrome.storage.sync.set({
              lastPickedColor: result.sRGBHex,
              pickedTimestamp: Date.now()
            });
            
            // 显示通知
            const notification = document.createElement('div');
            notification.style.cssText = `
              position: fixed; top: 20px; right: 20px; background: #4CAF50; color: white;
              padding: 12px 20px; border-radius: 6px; z-index: 10000; font-family: Arial;
              box-shadow: 0 4px 12px rgba(0,0,0,0.3); animation: fadeInOut 3s forwards;
            `;
            notification.textContent = `Color picked: ${result.sRGBHex}`;
            
            // 添加CSS动画
            if (!document.getElementById('colorconvert-animations')) {
              const style = document.createElement('style');
              style.id = 'colorconvert-animations';
              style.textContent = `
                @keyframes fadeInOut {
                  0% { opacity: 0; transform: translateX(100%); }
                  20%, 80% { opacity: 1; transform: translateX(0); }
                  100% { opacity: 0; transform: translateX(100%); }
                }
              `;
              document.head.appendChild(style);
            }
            
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);
            
            return result.sRGBHex;
          } catch (error) {
            console.log('EyeDropper cancelled or failed');
            return null;
          }
        } else {
          // 回退到自定义颜色选择器
          console.log('EyeDropper not supported, using custom picker');
          return 'not_supported';
        }
      }
    });
    
  } catch (error) {
    console.error('Failed to activate color picker:', error);
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'ColorConvert Error',
      message: 'Cannot access this page'
    });
  }
}

// 分析页面颜色
async function analyzePageColors(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    
    // 检查是否为受限页面
    if (isRestrictedUrl(tab.url)) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'ColorConvert',
        message: 'Cannot analyze colors on this page (browser restrictions)'
      });
      return;
    }
    
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      function: analyzePageColorsScript
    });
    
    // 存储分析结果
    const colors = results[0].result;
    await chrome.storage.local.set({
      [`pageColors_${tabId}`]: {
        colors: colors,
        timestamp: Date.now(),
        url: (await chrome.tabs.get(tabId)).url
      }
    });
    
    // 发送通知
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'ColorConvert',
      message: `Found ${colors.length} unique colors on this page`
    });
  } catch (error) {
    console.error('Failed to analyze colors:', error);
  }
}

// 转换选中的颜色
async function convertSelectedColor(tabId, selectedText) {
  if (!selectedText) return;
  
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      function: convertColorScript,
      args: [selectedText.trim()]
    });
    
    const conversion = results[0].result;
    if (conversion) {
      // 显示转换结果
      await chrome.scripting.executeScript({
        target: { tabId },
        function: showConversionResult,
        args: [conversion]
      });
    }
  } catch (error) {
    console.error('Failed to convert color:', error);
  }
}

// 检查无障碍性
async function checkAccessibility(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    
    // 检查是否为受限页面
    if (isRestrictedUrl(tab.url)) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'ColorConvert',
        message: 'Cannot check accessibility on this page (browser restrictions)'
      });
      return;
    }
    
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      function: checkAccessibilityScript
    });
    
    const accessibilityReport = results[0].result;
    
    // 存储报告
    await chrome.storage.local.set({
      [`accessibilityReport_${tabId}`]: {
        report: accessibilityReport,
        timestamp: Date.now()
      }
    });
    
    // 显示结果
    await chrome.scripting.executeScript({
      target: { tabId },
      function: showAccessibilityReport,
      args: [accessibilityReport]
    });
  } catch (error) {
    console.error('Failed to check accessibility:', error);
  }
}

// 生成调色板
async function generatePalette(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    
    // 检查是否为受限页面
    if (isRestrictedUrl(tab.url)) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'ColorConvert',
        message: 'Cannot generate palette on this page (browser restrictions)'
      });
      return;
    }
    
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      function: generatePaletteScript
    });
    
    const palette = results[0].result;
    
    // 存储调色板
    await chrome.storage.local.set({
      [`palette_${Date.now()}`]: {
        colors: palette,
        timestamp: Date.now(),
        source: 'page_generation'
      }
    });
    
    // 显示调色板
    await chrome.scripting.executeScript({
      target: { tabId },
      function: showPaletteResult,
      args: [palette]
    });
  } catch (error) {
    console.error('Failed to generate palette:', error);
  }
}

// 导出颜色
async function exportColors(tabId) {
  try {
    // 获取页面颜色
    const pageColorsKey = `pageColors_${tabId}`;
    const result = await chrome.storage.local.get([pageColorsKey]);
    
    if (result[pageColorsKey]) {
      const colors = result[pageColorsKey].colors;
      const csvContent = generateCSV(colors);
      
      // 创建下载
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      
      await chrome.downloads.download({
        url: url,
        filename: `colors_${new Date().toISOString().slice(0, 10)}.csv`
      });
    }
  } catch (error) {
    console.error('Failed to export colors:', error);
  }
}

// 生成CSV内容
function generateCSV(colors) {
  const header = 'Color,HEX,RGB,HSL,Element\n';
  const rows = colors.map(color => 
    `"${color.name || 'Unknown'}","${color.hex}","${color.rgb}","${color.hsl}","${color.element || 'N/A'}"`
  ).join('\n');
  
  return header + rows;
}

// 注入脚本函数
function initColorPicker() {
  // 这个函数会在页面中执行
  if (window.colorPickerActive) return;
  
  window.colorPickerActive = true;
  
  // 创建覆盖层
  const overlay = document.createElement('div');
  overlay.id = 'colorconvert-picker-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.1);
    z-index: 999999;
    cursor: crosshair;
  `;
  
  // 创建预览框
  const preview = document.createElement('div');
  preview.id = 'colorconvert-preview';
  preview.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 200px;
    height: 120px;
    background: white;
    border: 2px solid #333;
    border-radius: 8px;
    padding: 10px;
    z-index: 1000000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    font-family: monospace;
    font-size: 12px;
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(preview);
  
  // 鼠标移动事件
  overlay.addEventListener('mousemove', (e) => {
    const element = document.elementFromPoint(e.clientX, e.clientY);
    if (element && element !== overlay) {
      const color = getComputedStyle(element).color;
      const bgColor = getComputedStyle(element).backgroundColor;
      
      preview.innerHTML = `
        <div style="margin-bottom: 8px; font-weight: bold;">Color Picker</div>
        <div style="display: flex; gap: 10px; margin-bottom: 8px;">
          <div style="width: 30px; height: 30px; background: ${color}; border: 1px solid #ccc;"></div>
          <div style="width: 30px; height: 30px; background: ${bgColor}; border: 1px solid #ccc;"></div>
        </div>
        <div>Text: ${color}</div>
        <div>Background: ${bgColor}</div>
        <div style="margin-top: 8px; font-size: 10px; color: #666;">Click to select</div>
      `;
    }
  });
  
  // 点击选择颜色
  overlay.addEventListener('click', (e) => {
    const element = document.elementFromPoint(e.clientX, e.clientY);
    if (element && element !== overlay) {
      const color = getComputedStyle(element).color;
      const bgColor = getComputedStyle(element).backgroundColor;
      
      // 发送选中的颜色到popup
      chrome.runtime.sendMessage({
        type: 'COLOR_PICKED',
        data: {
          textColor: color,
          backgroundColor: bgColor,
          element: element.tagName
        }
      });
      
      // 清理
      cleanup();
    }
  });
  
  // ESC键退出
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      cleanup();
    }
  });
  
  function cleanup() {
    overlay.remove();
    preview.remove();
    window.colorPickerActive = false;
  }
}

function analyzePageColorsScript() {
  const colors = new Set();
  const elements = document.querySelectorAll('*');
  
  elements.forEach(element => {
    const style = getComputedStyle(element);
    
    // 获取文本颜色
    const color = style.color;
    if (color && color !== 'rgba(0, 0, 0, 0)') {
      colors.add(color);
    }
    
    // 获取背景颜色
    const bgColor = style.backgroundColor;
    if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)') {
      colors.add(bgColor);
    }
    
    // 获取边框颜色
    const borderColor = style.borderColor;
    if (borderColor && borderColor !== 'rgba(0, 0, 0, 0)') {
      colors.add(borderColor);
    }
  });
  
  return Array.from(colors).slice(0, 50); // 限制数量
}

function convertColorScript(colorText) {
  // 简单的颜色转换逻辑
  const rgbMatch = colorText.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  const hexMatch = colorText.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
  
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch;
    const hex = '#' + [r, g, b].map(x => parseInt(x).toString(16).padStart(2, '0')).join('');
    return {
      original: colorText,
      hex: hex,
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: rgbToHsl(parseInt(r), parseInt(g), parseInt(b))
    };
  }
  
  if (hexMatch) {
    const hex = hexMatch[0];
    const rgb = hexToRgb(hex);
    if (rgb) {
      return {
        original: colorText,
        hex: hex,
        rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
        hsl: rgbToHsl(rgb.r, rgb.g, rgb.b)
      };
    }
  }
  
  return null;
}

function checkAccessibilityScript() {
  const issues = [];
  const elements = document.querySelectorAll('*');
  
  elements.forEach((element, index) => {
    if (index > 1000) return; // 限制检查数量
    
    const style = getComputedStyle(element);
    const color = style.color;
    const bgColor = style.backgroundColor;
    
    if (color && bgColor && color !== bgColor) {
      const contrast = calculateContrast(color, bgColor);
      
      if (contrast < 4.5) {
        issues.push({
          element: element.tagName,
          textColor: color,
          backgroundColor: bgColor,
          contrast: contrast.toFixed(2),
          level: contrast < 3 ? 'FAIL' : 'AA Large'
        });
      }
    }
  });
  
  return {
    totalChecked: Math.min(elements.length, 1000),
    issues: issues.slice(0, 20), // 限制问题数量
    summary: {
      pass: issues.filter(i => i.level !== 'FAIL').length,
      fail: issues.filter(i => i.level === 'FAIL').length
    }
  };
}

function generatePaletteScript() {
  // 基于页面主色调生成调色板
  const colors = analyzePageColorsScript();
  const dominantColors = colors.slice(0, 3);
  
  // 简单的调色板生成逻辑
  const palette = [];
  
  dominantColors.forEach(color => {
    const rgb = color.match(/\d+/g);
    if (rgb) {
      // 生成同色系变化
      const baseR = parseInt(rgb[0]);
      const baseG = parseInt(rgb[1]);
      const baseB = parseInt(rgb[2]);
      
      for (let i = 0; i < 3; i++) {
        const factor = 0.7 + (i * 0.3);
        const newR = Math.min(255, Math.floor(baseR * factor));
        const newG = Math.min(255, Math.floor(baseG * factor));
        const newB = Math.min(255, Math.floor(baseB * factor));
        
        palette.push(`rgb(${newR}, ${newG}, ${newB})`);
      }
    }
  });
  
  return palette.slice(0, 9); // 返回9色调色板
}

function showConversionResult(conversion) {
  const popup = document.createElement('div');
  popup.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 2px solid #333;
    border-radius: 8px;
    padding: 15px;
    z-index: 1000000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    font-family: monospace;
    font-size: 12px;
    min-width: 250px;
  `;
  
  popup.innerHTML = `
    <h3 style="margin: 0 0 10px 0;">Color Conversion</h3>
    <div>Original: ${conversion.original}</div>
    <div>HEX: ${conversion.hex}</div>
    <div>RGB: ${conversion.rgb}</div>
    <div>HSL: ${conversion.hsl}</div>
    <button onclick="this.parentElement.remove()" style="margin-top: 10px;">Close</button>
  `;
  
  document.body.appendChild(popup);
  
  setTimeout(() => {
    if (popup.parentElement) {
      popup.remove();
    }
  }, 5000);
}

function showAccessibilityReport(report) {
  const popup = document.createElement('div');
  popup.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 2px solid #333;
    border-radius: 8px;
    padding: 15px;
    z-index: 1000000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    font-family: monospace;
    font-size: 12px;
    max-width: 400px;
    max-height: 300px;
    overflow-y: auto;
  `;
  
  const issuesList = report.issues.map(issue => 
    `<li>${issue.element}: ${issue.contrast} (${issue.level})</li>`
  ).join('');
  
  popup.innerHTML = `
    <h3 style="margin: 0 0 10px 0;">Accessibility Report</h3>
    <div>Checked: ${report.totalChecked} elements</div>
    <div>Pass: ${report.summary.pass} | Fail: ${report.summary.fail}</div>
    <h4>Issues Found:</h4>
    <ul style="margin: 0; padding-left: 20px;">${issuesList}</ul>
    <button onclick="this.parentElement.remove()" style="margin-top: 10px;">Close</button>
  `;
  
  document.body.appendChild(popup);
}

function showPaletteResult(palette) {
  const popup = document.createElement('div');
  popup.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 2px solid #333;
    border-radius: 8px;
    padding: 15px;
    z-index: 1000000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    font-family: monospace;
    font-size: 12px;
    min-width: 300px;
  `;
  
  const colorBoxes = palette.map(color => 
    `<div style="display: inline-block; width: 30px; height: 30px; background: ${color}; border: 1px solid #ccc; margin: 2px;" title="${color}"></div>`
  ).join('');
  
  popup.innerHTML = `
    <h3 style="margin: 0 0 10px 0;">Generated Palette</h3>
    <div style="margin-bottom: 10px;">${colorBoxes}</div>
    <div style="font-size: 10px;">${palette.join(', ')}</div>
    <button onclick="this.parentElement.remove()" style="margin-top: 10px;">Close</button>
  `;
  
  document.body.appendChild(popup);
}

// 工具函数
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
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
  
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function calculateContrast(color1, color2) {
  // 简化的对比度计算
  const rgb1 = color1.match(/\d+/g);
  const rgb2 = color2.match(/\d+/g);
  
  if (!rgb1 || !rgb2) return 1;
  
  const l1 = (0.299 * rgb1[0] + 0.587 * rgb1[1] + 0.114 * rgb1[2]) / 255;
  const l2 = (0.299 * rgb2[0] + 0.587 * rgb2[1] + 0.114 * rgb2[2]) / 255;
  
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

// 检查是否为受限URL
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

// 处理消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 现在popup保持打开状态，消息可以直接在content script和popup之间传递
  // background script不需要处理这些颜色选择消息
  if (message.type === 'COLOR_PICKED' || 
      message.type === 'COLOR_PICKED_TO_POPUP' || 
      message.type === 'COLOR_PICKER_CLOSED') {
    // 这些消息由popup直接处理，background script无需介入
    return;
  }
});