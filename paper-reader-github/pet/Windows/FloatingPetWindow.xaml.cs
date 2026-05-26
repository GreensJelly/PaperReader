using System;
using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Microsoft.Win32;
using PaperReaderPet.Models;
using PaperReaderPet.Services;

namespace PaperReaderPet.Windows
{
    public partial class FloatingPetWindow : Window
    {
        private readonly PetCharacterService _petService;
        private readonly ClipboardService _clipboard;
        private PetCharacter? _currentPet;
        private DispatcherTimer? _animationTimer;
        private int _currentFrame;
        private string _apiKey = "";

        private bool _isDragging;
        private Point _dragStartScreen;
        private Point _lastMousePos;
        private bool _isMenuOpen;

        private const int BallSize = 80;
        private const int MenuWidth = 320;
        private const int MenuHeight = 460;
        private const int DragThreshold = 5;

        private static readonly string SettingsPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "PaperReader", "settings.json");

        public FloatingPetWindow(ClipboardService clipboard)
        {
            _clipboard = clipboard;
            InitializeComponent();
            _petService = new PetCharacterService();
            LoadSettings();

            var workArea = SystemParameters.WorkArea;
            Left = workArea.Right - BallSize - 30;
            Top = workArea.Bottom - BallSize - 80;

            LoadDefaultPet();
        }

        private void LoadSettings()
        {
            try
            {
                if (File.Exists(SettingsPath))
                {
                    var json = File.ReadAllText(SettingsPath);
                    var s = JsonSerializer.Deserialize<SettingsData>(json);
                    if (s != null) _apiKey = s.ApiKey ?? "";
                }
            }
            catch { }
        }

        private void SaveSettings()
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
                var json = JsonSerializer.Serialize(new SettingsData { ApiKey = _apiKey });
                File.WriteAllText(SettingsPath, json);
            }
            catch { }
        }

        private void LoadDefaultPet()
        {
            var chars = _petService.GetAvailableCharacters();
            if (chars.Count > 0) LoadPet(chars[0]);
        }

        public void LoadPet(PetCharacter pet)
        {
            _currentPet = pet;
            _currentFrame = 0;
            _animationTimer?.Stop();
            ShowFrame(0);

            _animationTimer = new DispatcherTimer
            {
                Interval = TimeSpan.FromMilliseconds(pet.AnimationSpeed)
            };
            _animationTimer.Tick += (_, _) =>
            {
                _currentFrame = (_currentFrame + 1) % pet.TotalFrames;
                ShowFrame(_currentFrame);
            };
            _animationTimer.Start();
        }

        private void ShowFrame(int frameIndex)
        {
            if (_currentPet == null) return;
            var frame = _petService.LoadFrame(
                _currentPet.SpriteSheetPath, frameIndex,
                _currentPet.FrameWidth, _currentPet.FrameHeight);
            if (frame != null) BallImage.Source = frame;
        }

        #region 拖拽与点击

        private void ClearPositionAnimations()
        {
            BeginAnimation(LeftProperty, null);
            BeginAnimation(TopProperty, null);
        }

        private void Ball_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        {
            if (_isMenuOpen) return;

            _isDragging = false;
            ClearPositionAnimations();
            _isDragging = true;
            _dragStartScreen = PointToScreen(e.GetPosition(this));
            _lastMousePos = _dragStartScreen;
            Mouse.Capture(BallEllipse);
            e.Handled = true;
        }

        private void Ball_MouseMove(object sender, MouseEventArgs e)
        {
            if (!_isDragging || _isMenuOpen) return;

            var currentPos = PointToScreen(e.GetPosition(this));
            Left += currentPos.X - _lastMousePos.X;
            Top += currentPos.Y - _lastMousePos.Y;
            _lastMousePos = currentPos;
        }

        private void Ball_MouseLeftButtonUp(object sender, MouseButtonEventArgs e)
        {
            EndDrag();

            var upPos = PointToScreen(e.GetPosition(this));
            var dist = Math.Abs(upPos.X - _dragStartScreen.X) + Math.Abs(upPos.Y - _dragStartScreen.Y);

            if (dist < DragThreshold)
                ToggleMenu();
            else
                SnapToEdge();
        }

        private void EndDrag()
        {
            _isDragging = false;
            if (Mouse.Captured == BallEllipse)
                Mouse.Capture(null);
        }

        #endregion

        #region 菜单

        private void ToggleMenu()
        {
            if (_isMenuOpen) CloseMenu();
            else ShowMenu();
        }

        private void ShowMenu()
        {
            _isMenuOpen = true;
            ClearPositionAnimations();

            BallView.Visibility = Visibility.Collapsed;
            MenuView.Visibility = Visibility.Visible;
            MainGrid.Width = MenuWidth;
            MainGrid.Height = MenuHeight;
            Width = MenuWidth;
            Height = MenuHeight;

            ClampWindowToWorkArea();
        }

        private void CloseMenu()
        {
            _isMenuOpen = false;
            MenuView.Visibility = Visibility.Collapsed;
            BallView.Visibility = Visibility.Visible;
            MainGrid.Width = BallSize;
            MainGrid.Height = BallSize;
            Width = BallSize;
            Height = BallSize;
        }

        private void ClampWindowToWorkArea()
        {
            var workArea = SystemParameters.WorkArea;
            if (Left + Width > workArea.Right) Left = workArea.Right - Width;
            if (Top + Height > workArea.Bottom) Top = workArea.Bottom - Height;
            if (Left < workArea.Left) Left = workArea.Left;
            if (Top < workArea.Top) Top = workArea.Top;
        }

        private void ShowMenu_Click(object sender, RoutedEventArgs e) => ShowMenu();
        private void CloseMenu_Click(object sender, RoutedEventArgs e) => CloseMenu();

        #endregion

        #region 功能面板

        private void OpenFeature_Click(object sender, RoutedEventArgs e)
        {
            if (sender is not Button btn) return;
            var panelKey = btn.Tag?.ToString();
            if (string.IsNullOrEmpty(panelKey)) return;

            CloseMenu();

            // 检查 WebView2 是否可用
            try 
            {
                var version = Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString();
                if (string.IsNullOrEmpty(version))
                    throw new Exception("WebView2 not found");
            }
            catch
            {
                var result = MessageBox.Show(
                    "需要 WebView2 才能使用此功能。是否现在下载安装？",
                    "需要 WebView2",
                    MessageBoxButton.YesNo,
                    MessageBoxImage.Question);

                if (result == MessageBoxResult.Yes)
                {
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo
                    {
                        FileName = "https://developer.microsoft.com/en-us/microsoft-edge/webview2/",
                        UseShellExecute = true
                    });
                }
                return;
            }

            try
            {
                var win = new FeaturePanelWindow(panelKey, _clipboard);
                win.Show();
            }
            catch (Exception ex)
            {
                MessageBox.Show($"打开面板失败: {ex.Message}", "错误");
            }
        }

        #endregion

        #region 边缘吸附

        private void SnapToEdge()
        {
            ClearPositionAnimations();
            var workArea = SystemParameters.WorkArea;
            var dl = Left - workArea.Left;
            var dr = workArea.Right - Left - Width;
            var dt = Top - workArea.Top;
            var db = workArea.Bottom - Top - Height;
            var min = Math.Min(Math.Min(dl, dr), Math.Min(dt, db));

            double tx = Left, ty = Top;
            if (min == dl) tx = workArea.Left;
            else if (min == dr) tx = workArea.Right - Width;
            else if (min == dt) ty = workArea.Top;
            else ty = workArea.Bottom - Height;

            var dur = TimeSpan.FromMilliseconds(250);
            var ease = new CubicEase { EasingMode = EasingMode.EaseOut };
            BeginAnimation(LeftProperty, new DoubleAnimation(Left, tx, dur) { EasingFunction = ease });
            BeginAnimation(TopProperty, new DoubleAnimation(Top, ty, dur) { EasingFunction = ease });
        }

        #endregion

        #region 角色与像素风

        private void Customize_Click(object sender, RoutedEventArgs e)
        {
            var dlg = new OpenFileDialog { Title = "选择图片", Filter = "图片|*.png;*.jpg;*.jpeg;*.bmp|所有|*.*" };
            if (dlg.ShowDialog() == true) GeneratePetFromImage(dlg.FileName);
        }

        private async void GeneratePetFromImage(string path)
        {
            if (string.IsNullOrEmpty(_apiKey))
            {
                MessageBox.Show("请先在设置中配置 API Key", "Paper Reader");
                return;
            }

            var pet = await _petService.GenerateFromImageAsync(path, _apiKey);
            if (pet != null)
            {
                LoadPet(pet);
                MessageBox.Show("角色已更新", "Paper Reader");
            }
            else
            {
                MessageBox.Show("生成失败，已保留当前角色", "Paper Reader");
            }
        }

        private void SwitchCharacter_Click(object sender, RoutedEventArgs e)
        {
            var chars = _petService.GetAvailableCharacters();
            if (chars.Count > 1)
            {
                var idx = chars.FindIndex(c => c.Id == _currentPet?.Id);
                LoadPet(chars[(idx + 1) % chars.Count]);
            }
        }

        private void PixelConvert_Click(object sender, RoutedEventArgs e)
        {
            var dlg = new OpenFileDialog { Title = "选择图片", Filter = "图片|*.png;*.jpg;*.jpeg;*.bmp|所有|*.*" };
            if (dlg.ShowDialog() != true) return;

            var sfd = new SaveFileDialog { Title = "保存像素风图片", Filter = "PNG|*.png", DefaultExt = ".png" };
            if (sfd.ShowDialog() != true) return;

            try
            {
                _petService.ConvertToPixelArt(dlg.FileName, sfd.FileName, 64);
                MessageBox.Show($"已保存到:\n{sfd.FileName}", "Paper Reader");
            }
            catch (Exception ex)
            {
                MessageBox.Show($"转换失败: {ex.Message}", "Paper Reader");
            }
        }

        #endregion

        public void HidePet() => Hide();
        public void ShowPet() { Show(); Activate(); }

        private void Hide_Click(object sender, RoutedEventArgs e) => HidePet();
        private void Exit_Click(object sender, RoutedEventArgs e) => Application.Current.Shutdown();

        protected override void OnClosed(EventArgs e)
        {
            _animationTimer?.Stop();
            base.OnClosed(e);
        }

        private class SettingsData
        {
            public string ApiKey { get; set; } = "";
            public int AnimationSpeed { get; set; } = 120;
        }
    }
}
