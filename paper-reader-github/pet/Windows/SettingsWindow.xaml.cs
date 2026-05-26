using System.IO;
using System.Text.Json;
using System.Windows;

namespace PaperReaderPet.Windows
{
    public partial class SettingsWindow : Window
    {
        private static readonly string SettingsPath = Path.Combine(
            System.Environment.GetFolderPath(System.Environment.SpecialFolder.LocalApplicationData),
            "PaperReader", "settings.json");

        public string ApiKey { get; private set; } = "";
        public int AnimationSpeed { get; private set; } = 120;

        public SettingsWindow()
        {
            InitializeComponent();
            LoadSettings();
        }

        private void LoadSettings()
        {
            try {
                if (File.Exists(SettingsPath)) {
                    var json = File.ReadAllText(SettingsPath);
                    var settings = JsonSerializer.Deserialize<SettingsData>(json);
                    if (settings != null) {
                        ApiKeyBox.Text = settings.ApiKey ?? "";
                        AnimSpeedBox.Text = settings.AnimationSpeed.ToString();
                    }
                }
            }
            catch { }
        }

        private void Save_Click(object sender, RoutedEventArgs e)
        {
            ApiKey = ApiKeyBox.Text;
            int.TryParse(AnimSpeedBox.Text, out int speed);
            AnimationSpeed = speed > 0 ? speed : 120;

            // 保存设置
            try {
                Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
                var settings = new SettingsData { ApiKey = ApiKey, AnimationSpeed = AnimationSpeed };
                var json = JsonSerializer.Serialize(settings, new JsonSerializerOptions { WriteIndented = true });
                File.WriteAllText(SettingsPath, json);
            }
            catch { }

            DialogResult = true;
            Close();
        }

        private void Cancel_Click(object sender, RoutedEventArgs e)
        {
            DialogResult = false;
            Close();
        }

        private class SettingsData
        {
            public string ApiKey { get; set; } = "";
            public int AnimationSpeed { get; set; } = 120;
        }
    }
}
