# ColorConvert Chrome Extension

## Professional Color Tool Suite Chrome Extension

🌐 **Official Website**: [https://colorconvert.net/](https://colorconvert.net/)

📖 **Languages**: [English](README.md) | [中文](ZH_README.md)

### 🚀 Core Features

#### 1. 🎨 Powerful Color Picker (Eyedropper Tool)
- **One-Click Activation**: Click extension icon or use shortcut `Ctrl+Shift+P`
- **Real-time Preview**: Color preview window appears on mouse hover
- **Smart Detection**: Automatically detects text color and background color
- **Element Highlighting**: Highlights currently selected elements
- **Multiple Picking Modes**: Supports automatic selection of text color and background color

#### 2. 🔄 Universal Color Format Converter
- **Supported Formats**: HEX, RGB, HSL, HSV, CMYK, LAB, LCH, OKLAB, OKLCH
- **Batch Conversion**: Convert multiple color values at once
- **Real-time Conversion**: Instant conversion to target format on input
- **Format Validation**: Automatic validation of color format validity
- **Export Feature**: Support CSV format export of conversion results

#### 3. 🌈 Smart Palette Generator
- **Page Extraction**: Automatically analyze web pages and extract dominant colors
- **Harmonic Color Schemes**: Generate 5 harmonic color schemes based on color theory
  - Complementary
  - Triadic
  - Analogous
  - Monochromatic
  - Split Complementary
- **Palette Management**: Save, export, and manage custom palettes

#### 4. 🔍 Webpage Color Analyzer
- **Full Page Scanning**: Analyze color usage across all page elements
- **Dominant Color Statistics**: Statistics of most frequently used colors and usage frequency
- **Color Distribution**: Visual display of color distribution
- **Element Location**: Click colors to locate elements using that color

#### 5. ♿ Accessibility Compliance Checker
- **WCAG 2.1 Standards**: Compliant with Web Content Accessibility Guidelines
- **Contrast Detection**: Automatically detect contrast between text and background
- **Compliance Assessment**: Provide AA and AAA level compliance assessment
- **Issue Location**: Precisely locate elements with insufficient contrast
- **Fix Suggestions**: Provide color adjustment recommendations

#### 6. 📚 Smart History Management
- **Auto Recording**: Automatically save picked and used colors
- **Quick Access**: One-click reuse of historical colors
- **Smart Deduplication**: Automatically remove duplicate colors
- **Capacity Management**: Intelligent history record capacity management

#### 7. 🖱️ Context Menu Integration
- **Quick Actions**: Quick access to all features via right-click menu
- **Selected Text Conversion**: Right-click selected color text for conversion
- **Page Analysis**: Quick analysis of current page colors via right-click
- **Accessibility Check**: Quick accessibility check via right-click

#### 8. ⚙️ Highly Configurable Settings System
- **Format Preferences**: Set default color formats and precision
- **Shortcut Configuration**: Customize keyboard shortcuts
- **Display Options**: Configure preview windows and tooltips
- **Storage Management**: Manage history and palette capacity
- **Import/Export**: Support settings and data import/export

### 🎯 Keyboard Shortcuts

| Shortcut | Function |
|----------|----------|
| `Ctrl+Shift+P` | Activate color picker |
| `Ctrl+Shift+A` | Analyze page colors |
| `Ctrl+Shift+C` | Check accessibility |
| `ESC` | Exit color picker |

### 📁 Project Structure

```
chrome/
├── manifest.json          # Extension configuration file
├── background.js          # Background service script
├── popup.html             # Extension popup interface
├── popup.css              # Popup styles
├── popup.js               # Popup logic
├── content.js             # Content script
├── content.css            # Content script styles
├── options.html           # Settings page
├── options.css            # Settings page styles
├── options.js             # Settings page logic
├── utils/
│   └── color-utils.js     # Color utility library
└── icons/
    ├── icon16.png         # 16x16 icon
    ├── icon32.png         # 32x32 icon
    ├── icon48.png         # 48x48 icon
    └── icon128.png        # 128x128 icon
```

### 🛠️ Installation Instructions

#### Developer Mode Installation:

1. Open Chrome browser
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked extension"
5. Select the `chrome` folder

#### Required Icon Files:

Create PNG icon files of the following sizes and place them in the `icons/` directory:
- `icon16.png` (16x16 pixels)
- `icon32.png` (32x32 pixels)  
- `icon48.png` (48x48 pixels)
- `icon128.png` (128x128 pixels)

Recommend using ColorConvert.net logo and ensure clarity at all sizes.

### 🎨 Design Features

#### User Interface:
- **Modern Design**: Modern gradients and shadow effects
- **Responsive Layout**: Adapts to different screen sizes
- **Dark Mode Support**: Automatically adapts to system theme
- **Accessible Design**: Supports keyboard navigation and screen readers

#### Performance Optimization:
- **Smart Caching**: Cache analysis results to avoid redundant calculations
- **Batch Processing**: Process large numbers of elements in batches to avoid lag
- **Memory Management**: Smart memory usage management to prevent leaks
- **Asynchronous Processing**: All time-consuming operations execute asynchronously

#### User Experience:
- **Instant Feedback**: All operations provide immediate visual feedback
- **Toast Notifications**: Friendly success/failure notifications
- **Progress Indicators**: Show progress for long-running operations
- **Error Handling**: Graceful error handling and recovery

### 📊 Technical Features

#### Color Processing Engine:
- **Precise Conversion**: Uses professional color space conversion algorithms
- **Multi-format Support**: Supports 10+ common color formats
- **Color Theory**: Generate harmonic color schemes based on scientific color theory
- **Contrast Algorithms**: WCAG-compliant contrast calculation

#### Storage System:
- **Sync Storage**: Uses Chrome sync storage for multi-device synchronization
- **Data Compression**: Smart data compression to save space
- **Version Compatibility**: Backward-compatible data formats
- **Import/Export**: Complete data import/export functionality

### 🔧 Extension Configuration

#### Permission Explanation:
- `activeTab`: Access current tab (color picking)
- `storage`: Store user settings and history
- `contextMenus`: Right-click menu functionality
- `scripting`: Inject content scripts
- `tabs`: Get tab information

#### Security Features:
- **Principle of Least Privilege**: Only request necessary permissions
- **Data Localization**: All data processing performed locally
- **Privacy Protection**: No collection or transmission of user data
- **Secure Injection**: Safe content script injection mechanism

### 🚀 Future Roadmap

#### V1.1 Planned Features:
- **Color Blind Friendly**: Accessibility features for color blind users
- **Team Collaboration**: Palette sharing functionality
- **API Integration**: Integration with design tool APIs
- **Advanced Cloud Sync**: Enhanced cloud synchronization features

#### V1.2 Planned Features:
- **AI Color Matching**: AI-based intelligent color suggestions
- **Brand Color Library**: Famous brand color library
- **Trend Analysis**: Color trend analysis functionality
- **Batch Website Analysis**: Analyze multiple websites in batch

### 💝 Open Source Contribution

This extension is the Chrome extension version based on the ColorConvert.net project. Welcome to:
- 🐛 Report bugs
- 💡 Suggest features  
- 🔧 Contribute code
- 📖 Improve documentation
- 🌍 Provide translations

### 📄 License

MIT License - See LICENSE file in project root directory

---

**ColorConvert Chrome Extension** - Making color work simple and efficient! 🎨✨