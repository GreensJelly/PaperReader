using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Forms;
using Application = System.Windows.Application;

namespace PaperReaderPet
{
    public partial class App : Application
    {
        private static Mutex? _mutex;
        private NotifyIcon? _tray;
        private Windows.FloatingPetWindow? _petWindow;
        private Services.ClipboardService? _clipboard;

        protected override void OnStartup(StartupEventArgs e)
        {
            _mutex = new Mutex(true, "PaperReader_SingleInstance_v1", out bool created);
            if (!created)
            {
                System.Windows.MessageBox.Show("Paper Reader 已在运行", "提示", MessageBoxButton.OK, MessageBoxImage.Information);
                Shutdown();
                return;
            }

            base.OnStartup(e);
            ShutdownMode = ShutdownMode.OnMainWindowClose;

            // 检查并安装 WebView2
            if (!CheckWebView2Installed())
            {
                var result = System.Windows.MessageBox.Show(
                    "需要安装 Microsoft Edge WebView2 运行才能使用完整功能。\n\n是否立即下载安装？",
                    "安装 WebView2",
                    MessageBoxButton.YesNo,
                    MessageBoxImage.Question);

                if (result == MessageBoxResult.Yes)
                {
                    InstallWebView2();
                    return;
                }
            }

            _clipboard = new Services.ClipboardService();
            _petWindow = new Windows.FloatingPetWindow(_clipboard);
            MainWindow = _petWindow;
            _petWindow.Show();

            SetupTray();
        }

        private bool CheckWebView2Installed()
        {
            try
            {
                var version = Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString();
                return !string.IsNullOrEmpty(version);
            }
            catch
            {
                return false;
            }
        }

        private void InstallWebView2()
        {
            try
            {
                // 使用 Evergreen Bootstrapper 安装
                var url = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
                var tempPath = Path.Combine(Path.GetTempPath(), "MicrosoftEdgeWebview2Setup.exe");

                // 显示下载进度窗口
                var downloadWindow = new Windows.DownloadWindow();
                downloadWindow.Show();

                Task.Run(async () =>
                {
                    try
                    {
                        using var client = new HttpClient();
                        var data = await client.GetByteArrayAsync(url);
                        await File.WriteAllBytesAsync(tempPath, data);

                        Dispatcher.Invoke(() =>
                        {
                            downloadWindow.Close();
                            // 启动安装程序
                            var psi = new ProcessStartInfo
                            {
                                FileName = tempPath,
                                Arguments = "/silent /install",
                                UseShellExecute = true,
                                Verb = "runas"
                            };
                            Process.Start(psi);

                            System.Windows.MessageBox.Show(
                                "WebView2 安装程序已启动，请完成安装后重新运行 Paper Reader。",
                                "安装中",
                                MessageBoxButton.OK,
                                MessageBoxImage.Information);

                            Shutdown();
                        });
                    }
                    catch (Exception ex)
                    {
                        Dispatcher.Invoke(() =>
                        {
                            downloadWindow.Close();
                            // 下载失败，打开浏览器让用户手动下载
                            var result = System.Windows.MessageBox.Show(
                                $"自动下载失败: {ex.Message}\n\n是否打开浏览器手动下载？",
                                "下载失败",
                                MessageBoxButton.YesNo,
                                MessageBoxImage.Error);

                            if (result == MessageBoxResult.Yes)
                            {
                                Process.Start(new ProcessStartInfo
                                {
                                    FileName = "https://developer.microsoft.com/en-us/microsoft-edge/webview2/",
                                    UseShellExecute = true
                                });
                            }
                            Shutdown();
                        });
                    }
                });
            }
            catch (Exception ex)
            {
                System.Windows.MessageBox.Show($"启动安装失败: {ex.Message}", "错误", MessageBoxButton.OK, MessageBoxImage.Error);
                Shutdown();
            }
        }

        private void SetupTray()
        {
            try
            {
                var iconPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "icon.ico");
                var trayIcon = File.Exists(iconPath) ? new Icon(iconPath) : System.Drawing.SystemIcons.Application;

                _tray = new NotifyIcon
                {
                    Icon = trayIcon,
                    Text = "Paper Reader v1.2.0",
                    Visible = true
                };

                _tray.DoubleClick += (_, _) => _petWindow?.ShowPet();

                var menu = new ContextMenuStrip();
                menu.Items.Add("显示悬浮窗", null, (_, _) => _petWindow?.ShowPet());
                menu.Items.Add("隐藏", null, (_, _) => _petWindow?.HidePet());
                menu.Items.Add(new ToolStripSeparator());
                menu.Items.Add("退出", null, (_, _) => Shutdown());
                _tray.ContextMenuStrip = menu;
            }
            catch { }
        }

        protected override void OnExit(ExitEventArgs e)
        {
            _tray?.Dispose();
            _mutex?.ReleaseMutex();
            _mutex?.Dispose();
            base.OnExit(e);
        }
    }
}
