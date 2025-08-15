// ColorConvert Chrome Extension - Color Utilities

class ColorUtils {
    // 验证颜色字符串
    static validateColor(color) {
        try {
            // 创建临时元素测试颜色
            const tempElement = document.createElement('div');
            tempElement.style.color = color;
            
            // 如果浏览器接受这个颜色值，它会被设置
            if (tempElement.style.color) {
                return { isValid: true, format: this.detectFormat(color) };
            }
            
            // 额外的格式检测
            const formats = [
                { regex: /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, format: 'hex' },
                { regex: /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/, format: 'rgb' },
                { regex: /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/, format: 'rgba' },
                { regex: /^hsl\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*\)$/, format: 'hsl' },
                { regex: /^hsla\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*,\s*[\d.]+\s*\)$/, format: 'hsla' },
                { regex: /^hsv\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*\)$/, format: 'hsv' },
                { regex: /^cmyk\(\s*\d+%\s*,\s*\d+%\s*,\s*\d+%\s*,\s*\d+%\s*\)$/, format: 'cmyk' },
                { regex: /^lab\(\s*[\d.-]+\s*,\s*[\d.-]+\s*,\s*[\d.-]+\s*\)$/, format: 'lab' },
                { regex: /^lch\(\s*[\d.-]+\s*,\s*[\d.-]+\s*,\s*[\d.-]+\s*\)$/, format: 'lch' }
            ];
            
            for (const { regex, format } of formats) {
                if (regex.test(color.trim())) {
                    return { isValid: true, format };
                }
            }
            
            return { isValid: false };
        } catch {
            return { isValid: false };
        }
    }
    
    // 检测颜色格式
    static detectFormat(color) {
        const trimmed = color.trim().toLowerCase();
        
        if (trimmed.startsWith('#')) return 'hex';
        if (trimmed.startsWith('rgb(')) return 'rgb';
        if (trimmed.startsWith('rgba(')) return 'rgba';
        if (trimmed.startsWith('hsl(')) return 'hsl';
        if (trimmed.startsWith('hsla(')) return 'hsla';
        if (trimmed.startsWith('hsv(')) return 'hsv';
        if (trimmed.startsWith('cmyk(')) return 'cmyk';
        if (trimmed.startsWith('lab(')) return 'lab';
        if (trimmed.startsWith('lch(')) return 'lch';
        
        // 检查是否是CSS颜色名称
        const namedColors = [
            'red', 'green', 'blue', 'white', 'black', 'yellow', 'cyan', 'magenta',
            'orange', 'purple', 'pink', 'brown', 'gray', 'grey', 'transparent'
        ];
        
        if (namedColors.includes(trimmed)) return 'named';
        
        return 'unknown';
    }
    
    // RGB转HEX
    static rgbToHex(r, g, b) {
        const toHex = (n) => {
            const hex = Math.round(Math.max(0, Math.min(255, n))).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    }
    
    // HEX转RGB
    static hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }
    
    // RGB转HSL
    static rgbToHsl(r, g, b) {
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
        
        return {
            h: Math.round(h * 360),
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }
    
    // HSL转RGB
    static hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;
        
        let r, g, b;
        
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        
        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }
    
    // RGB转HSV
    static rgbToHsv(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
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
    
    // HSV转RGB
    static hsvToRgb(h, s, v) {
        h /= 360;
        s /= 100;
        v /= 100;
        
        const c = v * s;
        const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
        const m = v - c;
        
        let r = 0, g = 0, b = 0;
        
        if (h >= 0 && h < 1/6) {
            r = c; g = x; b = 0;
        } else if (h >= 1/6 && h < 2/6) {
            r = x; g = c; b = 0;
        } else if (h >= 2/6 && h < 3/6) {
            r = 0; g = c; b = x;
        } else if (h >= 3/6 && h < 4/6) {
            r = 0; g = x; b = c;
        } else if (h >= 4/6 && h < 5/6) {
            r = x; g = 0; b = c;
        } else if (h >= 5/6 && h < 1) {
            r = c; g = 0; b = x;
        }
        
        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255)
        };
    }
    
    // RGB转CMYK
    static rgbToCmyk(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        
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
    
    // CMYK转RGB
    static cmykToRgb(c, m, y, k) {
        c /= 100;
        m /= 100;
        y /= 100;
        k /= 100;
        
        const r = 255 * (1 - c) * (1 - k);
        const g = 255 * (1 - m) * (1 - k);
        const b = 255 * (1 - y) * (1 - k);
        
        return {
            r: Math.round(r),
            g: Math.round(g),
            b: Math.round(b)
        };
    }
    
    // 获取颜色的所有格式转换
    static convertToAllFormats(color) {
        try {
            // 首先规范化颜色为RGB
            let rgb = this.normalizeToRgb(color);
            if (!rgb) return null;
            
            const { r, g, b } = rgb;
            
            // 转换为所有格式
            const hex = this.rgbToHex(r, g, b);
            const hsl = this.rgbToHsl(r, g, b);
            const hsv = this.rgbToHsv(r, g, b);
            const cmyk = this.rgbToCmyk(r, g, b);
            
            return {
                hex: hex,
                rgb: `rgb(${r}, ${g}, ${b})`,
                rgba: `rgba(${r}, ${g}, ${b}, 1)`,
                hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
                hsla: `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, 1)`,
                hsv: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`,
                cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
                
                // 分离的值
                rgbValues: { r, g, b },
                hslValues: hsl,
                hsvValues: hsv,
                cmykValues: cmyk
            };
        } catch (error) {
            console.error('Color conversion error:', error);
            return null;
        }
    }
    
    // 规范化颜色为RGB
    static normalizeToRgb(color) {
        const trimmed = color.trim();
        
        // HEX格式
        if (trimmed.startsWith('#')) {
            return this.hexToRgb(trimmed);
        }
        
        // RGB格式
        const rgbMatch = trimmed.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
        if (rgbMatch) {
            return {
                r: parseInt(rgbMatch[1]),
                g: parseInt(rgbMatch[2]),
                b: parseInt(rgbMatch[3])
            };
        }
        
        // RGBA格式
        const rgbaMatch = trimmed.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*[\d.]+\s*\)/);
        if (rgbaMatch) {
            return {
                r: parseInt(rgbaMatch[1]),
                g: parseInt(rgbaMatch[2]),
                b: parseInt(rgbaMatch[3])
            };
        }
        
        // HSL格式
        const hslMatch = trimmed.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
        if (hslMatch) {
            return this.hslToRgb(
                parseInt(hslMatch[1]),
                parseInt(hslMatch[2]),
                parseInt(hslMatch[3])
            );
        }
        
        // HSV格式
        const hsvMatch = trimmed.match(/hsv\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
        if (hsvMatch) {
            return this.hsvToRgb(
                parseInt(hsvMatch[1]),
                parseInt(hsvMatch[2]),
                parseInt(hsvMatch[3])
            );
        }
        
        // CMYK格式
        const cmykMatch = trimmed.match(/cmyk\(\s*(\d+)%\s*,\s*(\d+)%\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
        if (cmykMatch) {
            return this.cmykToRgb(
                parseInt(cmykMatch[1]),
                parseInt(cmykMatch[2]),
                parseInt(cmykMatch[3]),
                parseInt(cmykMatch[4])
            );
        }
        
        // 使用Canvas API处理命名颜色
        try {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
            return { r, g, b };
        } catch {
            return null;
        }
    }
    
    // 生成随机颜色
    static generateRandomColor(format = 'hex') {
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        
        const formats = this.convertToAllFormats(`rgb(${r}, ${g}, ${b})`);
        return formats ? formats[format] : '#000000';
    }
    
    // 计算对比度
    static calculateContrast(color1, color2) {
        const rgb1 = this.normalizeToRgb(color1);
        const rgb2 = this.normalizeToRgb(color2);
        
        if (!rgb1 || !rgb2) return 1;
        
        // 计算相对亮度
        const getLuminance = (r, g, b) => {
            const [rs, gs, bs] = [r, g, b].map(c => {
                c = c / 255;
                return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
        };
        
        const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
        const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
        
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        
        return (lighter + 0.05) / (darker + 0.05);
    }
    
    // 生成颜色和谐方案
    static generateColorHarmony(baseColor, type = 'complementary') {
        const rgb = this.normalizeToRgb(baseColor);
        if (!rgb) return [];
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        const colors = [];
        
        switch (type) {
            case 'complementary':
                const compHue = (hsl.h + 180) % 360;
                colors.push(this.hslToRgb(compHue, hsl.s, hsl.l));
                break;
                
            case 'triadic':
                const tri1 = (hsl.h + 120) % 360;
                const tri2 = (hsl.h + 240) % 360;
                colors.push(
                    this.hslToRgb(tri1, hsl.s, hsl.l),
                    this.hslToRgb(tri2, hsl.s, hsl.l)
                );
                break;
                
            case 'analogous':
                for (let i = -2; i <= 2; i++) {
                    if (i !== 0) {
                        const analogHue = (hsl.h + i * 30 + 360) % 360;
                        colors.push(this.hslToRgb(analogHue, hsl.s, hsl.l));
                    }
                }
                break;
                
            case 'monochromatic':
                for (let i = 1; i <= 4; i++) {
                    const lightness = Math.max(10, Math.min(90, hsl.l + (i * 15 - 30)));
                    colors.push(this.hslToRgb(hsl.h, hsl.s, lightness));
                }
                break;
                
            case 'splitComplementary':
                const split1 = (hsl.h + 150) % 360;
                const split2 = (hsl.h + 210) % 360;
                colors.push(
                    this.hslToRgb(split1, hsl.s, hsl.l),
                    this.hslToRgb(split2, hsl.s, hsl.l)
                );
                break;
        }
        
        return colors.map(rgb => this.rgbToHex(rgb.r, rgb.g, rgb.b));
    }
    
    // 获取颜色亮度
    static getLuminance(color) {
        const rgb = this.normalizeToRgb(color);
        if (!rgb) return 0;
        
        const { r, g, b } = rgb;
        const [rs, gs, bs] = [r, g, b].map(c => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
    
    // 判断颜色是否为深色
    static isDark(color) {
        return this.getLuminance(color) < 0.5;
    }
    
    // 获取适合的文本颜色
    static getContrastingTextColor(backgroundColor) {
        return this.isDark(backgroundColor) ? '#FFFFFF' : '#000000';
    }
    
    // 颜色混合
    static mixColors(color1, color2, ratio = 0.5) {
        const rgb1 = this.normalizeToRgb(color1);
        const rgb2 = this.normalizeToRgb(color2);
        
        if (!rgb1 || !rgb2) return null;
        
        const r = Math.round(rgb1.r * (1 - ratio) + rgb2.r * ratio);
        const g = Math.round(rgb1.g * (1 - ratio) + rgb2.g * ratio);
        const b = Math.round(rgb1.b * (1 - ratio) + rgb2.b * ratio);
        
        return this.rgbToHex(r, g, b);
    }
    
    // 调整颜色亮度
    static adjustBrightness(color, factor) {
        const rgb = this.normalizeToRgb(color);
        if (!rgb) return color;
        
        const r = Math.max(0, Math.min(255, Math.round(rgb.r * factor)));
        const g = Math.max(0, Math.min(255, Math.round(rgb.g * factor)));
        const b = Math.max(0, Math.min(255, Math.round(rgb.b * factor)));
        
        return this.rgbToHex(r, g, b);
    }
    
    // 调整颜色饱和度
    static adjustSaturation(color, factor) {
        const rgb = this.normalizeToRgb(color);
        if (!rgb) return color;
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        hsl.s = Math.max(0, Math.min(100, hsl.s * factor));
        
        const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
        return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    }
}

// 导出工具类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ColorUtils;
} else if (typeof window !== 'undefined') {
    window.ColorUtils = ColorUtils;
}