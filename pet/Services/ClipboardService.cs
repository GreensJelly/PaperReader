using System;
using System.Windows;

namespace PaperReaderPet.Services
{
    public class ClipboardService
    {
        public string ReadText()
        {
            try
            {
                if (Clipboard.ContainsText())
                    return Clipboard.GetText() ?? "";
            }
            catch { }
            return "";
        }
    }
}
