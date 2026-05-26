using System;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using PaperReaderPet.Services;

namespace PaperReaderPet.Windows
{
    public partial class FeaturePanelWindow : Window
    {
        private readonly string _panelKey;
        private readonly ClipboardService _clipboard;
        private WebView2? _webView;

        public FeaturePanelWindow(string panelKey, ClipboardService clipboard)
        {
            _panelKey = panelKey;
            _clipboard = clipboard;
            InitializeComponent();
            Title = GetPanelTitle(panelKey);
            Loaded += OnLoaded;
        }

        private static string GetPanelTitle(string key) => key switch
        {
            "search" => "文献检索 - Paper Reader",
            "translate" => "翻译 - Paper Reader",
            "knowledge" => "知识库 - Paper Reader",
            "notes" => "笔记 - Paper Reader",
            "settings" => "设置 - Paper Reader",
            _ => "Paper Reader"
        };

        private async void OnLoaded(object sender, RoutedEventArgs e)
        {
            try
            {
                // 动态创建 WebView2
                _webView = new WebView2();
                RootGrid.Children.Add(_webView);
                _webView.HorizontalAlignment = HorizontalAlignment.Stretch;
                _webView.VerticalAlignment = VerticalAlignment.Stretch;

                var userData = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "PaperReader", "WebView2");
                Directory.CreateDirectory(userData);

                var env = await CoreWebView2Environment.CreateAsync(null, userData);
                await _webView.EnsureCoreWebView2Async(env);

                _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
                _webView.CoreWebView2.WebMessageReceived += OnWebMessage;

                var wwwDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "www");
                var indexPath = Path.Combine(wwwDir, "index.html");

                if (!File.Exists(indexPath))
                {
                    ShowError($"未找到界面文件: {indexPath}");
                    return;
                }

                var script = $@"
                    window.__PANEL_ONLY__ = true;
                    window.__INITIAL_PANEL__ = '{_panelKey}';
                    window.electronAPI = {{
                        expand: () => {{}},
                        collapse: () => window.chrome.webview.postMessage(JSON.stringify({{ type: 'close' }})),
                        move: () => {{}},
                        hide: () => window.chrome.webview.postMessage(JSON.stringify({{ type: 'close' }})),
                        startCapture: () => window.chrome.webview.postMessage(JSON.stringify({{ type: 'startCapture' }})),
                        stopCapture: () => window.chrome.webview.postMessage(JSON.stringify({{ type: 'stopCapture' }})),
                        getClipboard: () => Promise.resolve(''),
                        isExpanded: () => Promise.resolve(true),
                        onCaptureContent: (cb) => {{ window.__onCapture = cb; }},
                        removeCaptureListener: () => {{ window.__onCapture = null; }},
                        onExpand: () => {{}},
                        onCollapse: () => {{}},
                        removeExpandListener: () => {{}},
                        removeCollapseListener: () => {{}}
                    }};
                ";

                await _webView.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync(script);
                _webView.Source = new Uri(indexPath);
            }
            catch (Exception ex)
            {
                ShowError($"加载失败: {ex.Message}");
            }
        }

        private void ShowError(string message)
        {
            RootGrid.Children.Clear();
            var panel = new StackPanel 
            { 
                HorizontalAlignment = HorizontalAlignment.Center, 
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(40)
            };
            
            panel.Children.Add(new TextBlock 
            { 
                Text = "⚠️", 
                FontSize = 48, 
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 0, 0, 16)
            });
            
            panel.Children.Add(new TextBlock 
            { 
                Text = message, 
                Foreground = System.Windows.Media.Brushes.White,
                FontSize = 14,
                TextWrapping = TextWrapping.Wrap,
                TextAlignment = TextAlignment.Center
            });
            
                var button = new Button 
                { 
                    Content = "下载 WebView2", 
                    Margin = new Thickness(0, 20, 0, 0),
                    Padding = new Thickness(16, 8, 16, 8),
                    Background = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(99, 102, 241)),
                    Foreground = System.Windows.Media.Brushes.White,
                    BorderThickness = new Thickness(0)
                };
                button.Click += (_, _) => 
                {
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo
                    {
                        FileName = "https://developer.microsoft.com/en-us/microsoft-edge/webview2/",
                        UseShellExecute = true
                    });
                };
                panel.Children.Add(button);
            
            RootGrid.Children.Add(panel);
        }

        private void OnWebMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                using var doc = JsonDocument.Parse(e.WebMessageAsJson);
                var type = doc.RootElement.GetProperty("type").GetString();
                Dispatcher.Invoke(() =>
                {
                    if (type == "close")
                        Close();
                });
            }
            catch { }
        }

        protected override void OnClosed(EventArgs e)
        {
            _webView?.Dispose();
            base.OnClosed(e);
        }
    }
}
