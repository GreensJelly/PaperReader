using System;

namespace PaperReaderPet.Models
{
    public class PetCharacter
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string Name { get; set; } = "Pet";
        public string SpriteSheetPath { get; set; } = "";
        public int FrameWidth { get; set; } = 64;
        public int FrameHeight { get; set; } = 64;
        public int TotalFrames { get; set; } = 8;
        public int AnimationSpeed { get; set; } = 120;
    }
}
