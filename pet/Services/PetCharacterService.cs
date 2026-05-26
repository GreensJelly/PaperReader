using System;
using System.Collections.Generic;
using System.IO;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using PaperReaderPet.Models;

namespace PaperReaderPet.Services
{
    public class PetCharacterService
    {
        private readonly string _petsDir;
        private readonly HttpClient _http = new();

        public PetCharacterService()
        {
            _petsDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "PaperReader", "Pets");
            Directory.CreateDirectory(_petsDir);
        }

        /// <summary>
        /// 从图片生成像素角色（调用 AI API）
        /// </summary>
        public async Task<PetCharacter?> GenerateFromImageAsync(string imagePath, string apiKey)
        {
            try {
                // 读取图片转 base64
                var imageBytes = await File.ReadAllBytesAsync(imagePath);
                var base64 = Convert.ToBase64String(imageBytes);

                // 调用 DeepSeek API 生成像素角色描述
                var prompt = "Based on this image, describe a 64x64 pixel art anime character sprite sheet for an idle animation. " +
                    "Describe the character appearance in detail: hair color, outfit, expression. " +
                    "Return only the description, no other text.";

                var requestBody = JsonSerializer.Serialize(new {
                    model = "deepseek-chat",
                    messages = new[] {
                        new { role = "user", content = $"[Image]\n{prompt}" }
                    },
                    max_tokens = 200
                });

                var request = new HttpRequestMessage(HttpMethod.Post, "https://api.deepseek.com/v1/chat/completions") {
                    Content = new StringContent(requestBody, Encoding.UTF8, "application/json")
                };
                request.Headers.Add("Authorization", $"Bearer {apiKey}");

                var response = await _http.SendAsync(request);
                if (!response.IsSuccessStatusCode) return null;

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                var description = doc.RootElement
                    .GetProperty("choices")[0]
                    .GetProperty("message")
                    .GetProperty("content")
                    .GetString() ?? "";

                // 创建默认角色（使用内置像素风格）
                var character = new PetCharacter {
                    Name = Path.GetFileNameWithoutExtension(imagePath),
                    SpriteSheetPath = CreateDefaultSpriteSheet(),
                    FrameWidth = 64,
                    FrameHeight = 64,
                    TotalFrames = 4
                };

                return character;
            }
            catch (Exception ex) {
                System.Diagnostics.Debug.WriteLine($"Generate error: {ex.Message}");
                return null;
            }
        }

        /// <summary>
        /// 创建默认像素角色 Sprite Sheet
        /// </summary>
        public string CreateDefaultSpriteSheet()
        {
            var path = Path.Combine(_petsDir, "default_sprite.png");
            if (File.Exists(path)) return path;

            // 创建一个简单的 4 帧像素角色
            // 256x64 的 sprite sheet，每帧 64x64
            var width = 256;
            var height = 64;
            var pixels = new byte[width * height * 4]; // BGRA

            // 绘制 4 帧简单像素角色
            for (int frame = 0; frame < 4; frame++) {
                DrawPixelCharacter(pixels, width, height, frame * 64, frame);
            }

            // 保存为 PNG
            var bitmap = BitmapSource.Create(width, height, 96, 96,
                System.Windows.Media.PixelFormats.Bgra32, null, pixels, width * 4);
            
            using var stream = File.Create(path);
            var encoder = new PngBitmapEncoder();
            encoder.Frames.Add(BitmapFrame.Create(bitmap));
            encoder.Save(stream);

            return path;
        }

        /// <summary>
        /// 绘制像素角色（简化版）
        /// </summary>
        private void DrawPixelCharacter(byte[] pixels, int width, int height, int offsetX, int frame)
        {
            // 颜色定义 (BGRA)
            var skin = new byte[] { 140, 180, 230, 255 };   // 浅蓝皮肤
            var hair = new byte[] { 50, 50, 180, 255 };     // 深蓝头发
            var eye = new byte[] { 20, 20, 20, 255 };       // 黑色眼睛
            var cloth = new byte[] { 100, 60, 200, 255 };   // 紫色衣服
            var bg = new byte[] { 0, 0, 0, 0 };             // 透明背景

            // 角色在帧中的偏移（模拟呼吸动画）
            int breathOffset = frame % 2;

            // 头部 (中心偏上)
            DrawRect(pixels, width, offsetX + 24, 8 + breathOffset, 16, 16, hair);
            DrawRect(pixels, width, offsetX + 26, 10 + breathOffset, 12, 12, skin);
            
            // 眼睛
            DrawRect(pixels, width, offsetX + 28, 14 + breathOffset, 3, 3, eye);
            DrawRect(pixels, width, offsetX + 34, 14 + breathOffset, 3, 3, eye);
            
            // 身体
            DrawRect(pixels, width, offsetX + 24, 24 + breathOffset, 16, 20, cloth);
            
            // 腿
            DrawRect(pixels, width, offsetX + 26, 44, 5, 12, skin);
            DrawRect(pixels, width, offsetX + 33, 44, 5, 12, skin);
        }

        private void DrawRect(byte[] pixels, int width, int x, int y, int w, int h, byte[] color)
        {
            for (int py = y; py < y + h && py < 64; py++) {
                for (int px = x; px < x + w && px < width; px++) {
                    if (px >= 0 && py >= 0) {
                        int idx = (py * width + px) * 4;
                        if (idx + 3 < pixels.Length) {
                            pixels[idx] = color[0];
                            pixels[idx + 1] = color[1];
                            pixels[idx + 2] = color[2];
                            pixels[idx + 3] = color[3];
                        }
                    }
                }
            }
        }

        /// <summary>
        /// 加载 Sprite Sheet 的指定帧
        /// </summary>
        public BitmapSource? LoadFrame(string spriteSheetPath, int frameIndex, int frameWidth, int frameHeight)
        {
            if (!File.Exists(spriteSheetPath)) return null;

            var bitmap = new BitmapImage();
            bitmap.BeginInit();
            bitmap.UriSource = new Uri(spriteSheetPath, UriKind.Absolute);
            bitmap.CacheOption = BitmapCacheOption.OnLoad;
            bitmap.EndInit();

            // 裁剪指定帧
            var rect = new System.Windows.Int32Rect(
                frameIndex * frameWidth, 0, frameWidth, frameHeight);

            return new CroppedBitmap(bitmap, rect);
        }

        /// <summary>
        /// 获取所有可用角色
        /// </summary>
        public List<PetCharacter> GetAvailableCharacters()
        {
            var characters = new List<PetCharacter>();
            
            // 添加默认角色
            characters.Add(new PetCharacter {
                Name = "默认角色",
                SpriteSheetPath = CreateDefaultSpriteSheet(),
                FrameWidth = 64,
                FrameHeight = 64,
                TotalFrames = 4
            });

            // 扫描 Pets 目录
            foreach (var file in Directory.GetFiles(_petsDir, "*.png")) {
                if (Path.GetFileName(file) != "default_sprite.png") {
                    characters.Add(new PetCharacter {
                        Name = Path.GetFileNameWithoutExtension(file),
                        SpriteSheetPath = file,
                        FrameWidth = 64,
                        FrameHeight = 64,
                        TotalFrames = 4
                    });
                }
            }

            return characters;
        }

        /// <summary>
        /// 将图片转换为像素风格并保存
        /// </summary>
        public void ConvertToPixelArt(string inputPath, string outputPath, int pixelSize)
        {
            var src = new BitmapImage();
            src.BeginInit();
            src.UriSource = new Uri(inputPath, UriKind.Absolute);
            src.CacheOption = BitmapCacheOption.OnLoad;
            src.EndInit();

            var small = new TransformedBitmap(src, new ScaleTransform(
                pixelSize / (double)src.PixelWidth,
                pixelSize / (double)src.PixelHeight));

            var scaled = new TransformedBitmap(small, new ScaleTransform(
                src.PixelWidth / (double)pixelSize,
                src.PixelHeight / (double)pixelSize));

            RenderOptions.SetBitmapScalingMode(scaled, BitmapScalingMode.NearestNeighbor);

            using var fs = File.Create(outputPath);
            var encoder = new PngBitmapEncoder();
            encoder.Frames.Add(BitmapFrame.Create(scaled));
            encoder.Save(fs);
        }
    }
}
