import { useState, useRef, useCallback } from "react";
import { useProcessHrPhoto } from "@workspace/api-client-react";
import { Upload, UserCircle, Sparkles, Loader2, RefreshCw, Download } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Home() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [originalFileName, setOriginalFileName] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");
  const [missingImageError, setMissingImageError] = useState<boolean>(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultMimeType, setResultMimeType] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const hrPhotoMutation = useProcessHrPhoto();

  const handleFileSelect = useCallback((file: File) => {
    if (!file || !file.type.startsWith("image/")) return;

    setImageMimeType(file.type);
    setOriginalFileName(file.name);
    setMissingImageError(false);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setSelectedImage(dataUrl);
      
      // Extract base64 without prefix
      const base64 = dataUrl.split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);

    // Reset state for new image
    setResultImage(null);
    setResultMimeType("");
    hrPhotoMutation.reset();
  }, [hrPhotoMutation]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleReset = () => {
    setSelectedImage(null);
    setImageBase64("");
    setImageMimeType("");
    setOriginalFileName("");
    setResultImage(null);
    setResultMimeType("");
    setPrompt("");
    setMissingImageError(false);
    hrPhotoMutation.reset();
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 100);
  };

  const handleGenerate = () => {
    if (!imageBase64 || !imageMimeType) {
      setMissingImageError(true);
      return;
    }
    setMissingImageError(false);

    hrPhotoMutation.mutate(
      {
        data: {
          imageBase64,
          imageMimeType,
          ...(prompt.trim() ? { prompt: prompt.trim() } : {}),
        }
      },
      {
        onSuccess: (data) => {
          setResultMimeType(data.imageMimeType);
          setResultImage(`data:${data.imageMimeType};base64,${data.imageBase64}`);
        }
      }
    );
  };

  const MIN_WIDTH = 1080;
  const MIN_HEIGHT = 1920;

  const handleDownload = () => {
    if (!resultImage) return;

    const img = new Image();
    img.onload = () => {
      // Scale up if smaller than minimum, keep if already large enough
      const scaleW = MIN_WIDTH / img.width;
      const scaleH = MIN_HEIGHT / img.height;
      const scale = Math.max(1, Math.max(scaleW, scaleH));

      const scaledW = Math.round(img.width * scale);
      const scaledH = Math.round(img.height * scale);

      // Canvas is exactly MIN_WIDTH × MIN_HEIGHT (or scaled size if larger)
      const canvasW = Math.max(MIN_WIDTH, scaledW);
      const canvasH = Math.max(MIN_HEIGHT, scaledH);

      const canvas = document.createElement("canvas");
      canvas.width = canvasW;
      canvas.height = canvasH;

      const ctx = canvas.getContext("2d")!;
      // White background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasW, canvasH);

      // Center the image on canvas
      const offsetX = Math.round((canvasW - scaledW) / 2);
      const offsetY = Math.round((canvasH - scaledH) / 2);
      ctx.drawImage(img, offsetX, offsetY, scaledW, scaledH);

      const baseName = originalFileName
        ? originalFileName.replace(/\.[^/.]+$/, "")
        : `hr-photo-${Date.now()}`;

      // Save as JPEG (photo format, smaller file)
      const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${baseName}_new.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    img.src = resultImage;
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 selection:text-primary pb-24">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/jpeg,image/png"
        onChange={onFileChange}
      />

      <header className="max-w-4xl mx-auto pt-20 pb-12 px-6 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4"
        >
          AI-фото для личного дела
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-lg text-muted-foreground max-w-2xl mx-auto"
        >
          Загрузите фото сотрудника и получите готовый портрет для личного дела
        </motion.p>
      </header>

      <main className="max-w-5xl mx-auto px-6 space-y-12">
        
        {/* Actions bar */}
        <div className="flex justify-center items-center gap-4">
          {!selectedImage ? (
            <Button size="lg" onClick={handleUploadClick} className="font-medium text-base h-12 px-8 shadow-sm">
              <Upload className="w-5 h-5 mr-2" />
              Загрузить фотографию
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={handleReset} className="text-muted-foreground hover:text-foreground">
              <RefreshCw className="w-4 h-4 mr-2" />
              Загрузить новую фотографию
            </Button>
          )}
        </div>

        {/* Comparison Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Panel */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider pl-1">Исходное фото</Label>
            <div 
              className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 transition-colors duration-200 ${
                !selectedImage 
                  ? isDragging 
                    ? "border-primary bg-primary/5 border-solid" 
                    : "border-muted-foreground/20 border-dashed hover:border-primary/50 hover:bg-muted/50 cursor-pointer" 
                  : "border-border bg-card shadow-sm"
              }`}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={!selectedImage ? handleUploadClick : undefined}
            >
              {selectedImage ? (
                <img 
                  src={selectedImage} 
                  alt="Original employee photo" 
                  className="w-full h-full object-contain bg-muted/20"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 shadow-sm">
                    <UserCircle className="w-8 h-8 text-muted-foreground/60" />
                  </div>
                  <p className="font-medium text-foreground mb-1">Перетащите фото сюда</p>
                  <p className="text-sm">или нажмите, чтобы выбрать файл</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider pl-1">Фото для личного дела</Label>
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-border bg-card shadow-sm flex items-center justify-center">
              <AnimatePresence mode="wait">
                {hrPhotoMutation.isPending ? (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-card/80 backdrop-blur-sm z-10"
                  >
                    <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                    <p className="text-sm font-medium text-primary">Обработка фото...</p>
                  </motion.div>
                ) : resultImage ? (
                  <motion.div key="result" className="relative w-full h-full group">
                    <motion.img 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      src={resultImage} 
                      alt="Processed employee photo" 
                      className="w-full h-full object-contain bg-muted/20"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center">
                      <Button variant="secondary" size="sm" onClick={handleDownload} className="font-medium">
                        <Download className="w-4 h-4 mr-2" />
                        Скачать фото
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center text-muted-foreground p-6 text-center h-full max-w-xs mx-auto"
                  >
                    <Sparkles className="w-8 h-8 text-muted-foreground/30 mb-4" />
                    <p className="text-sm text-muted-foreground/70 leading-relaxed">Здесь появится результат после обработки</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {resultImage && (
              <div className="flex justify-center mt-4 md:hidden">
                <Button onClick={handleDownload} className="w-full font-medium">
                  <Download className="w-4 h-4 mr-2" />
                  Скачать фото
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="max-w-2xl mx-auto space-y-6 pt-6">
          <div className="space-y-3">
            <Label htmlFor="prompt" className="text-base font-medium">Дополнительные пожелания (необязательно)</Label>
            <Textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Например: белый фон, убрать сильные блики, приглушить яркость одежды"
              className="resize-none min-h-[100px] text-base p-4 border-muted-foreground/20 focus-visible:ring-primary/50"
            />
          </div>

          {missingImageError && (
            <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive">
              <AlertDescription className="font-medium">Пожалуйста, загрузите фотографию сотрудника.</AlertDescription>
            </Alert>
          )}

          {hrPhotoMutation.isError && (
            <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive">
              <AlertDescription className="font-medium">Не удалось обработать фото. Попробуйте ещё раз.</AlertDescription>
            </Alert>
          )}

          <Button 
            size="lg" 
            className="w-full h-14 text-base font-medium shadow-sm transition-all"
            disabled={!selectedImage || hrPhotoMutation.isPending}
            onClick={handleGenerate}
          >
            {hrPhotoMutation.isPending ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Обработка фото...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                Сделать фото для личного дела
              </>
            )}
          </Button>
        </div>

      </main>
    </div>
  );
}