"""Offline listing samples; only model downloads, no Buffer or listing API calls."""
from pathlib import Path
import subprocess
from merk_social import render_video, narration_text


def main():
    out = Path("merk-previews")
    out.mkdir(exist_ok=True)
    image = out / "sample.jpg"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
                    "color=c=0x11191f:s=1080x1080", "-frames:v", "1",
                    "-threads", "1", str(image)], check=True, timeout=30)
    for name, title in [("toyota", "Toyota Yaris 2011 – GH₵ 130,000"),
                        ("iphone", "iPhone 15 Pro Max – GH₵ 7,300")]:
        render_video(image, out / (name + ".mp4"), title, "preview-" + name)
        (out / (name + ".txt")).write_text(narration_text(title), encoding="utf-8")
    image.unlink()
    for name in ("voice.wav", "music.wav"):
        (out / name).unlink(missing_ok=True)
    print("Two voice previews generated; no posts created.")


if __name__ == "__main__":
    main()
