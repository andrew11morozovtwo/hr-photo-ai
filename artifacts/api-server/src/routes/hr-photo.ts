import { Router, type IRouter } from "express";
import { ai, Modality } from "@workspace/integrations-gemini-ai";
import { ProcessHrPhotoBody, ProcessHrPhotoResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_INSTRUCTION = `Ты — AI‑система для подготовки формальных фотографий сотрудников для личных дел и HR‑досье.

Твоя задача — отредактировать загруженное пользователем фото сотрудника так, чтобы оно стало формальным портретом для личного дела, сохранив личность человека и естественность изображения.

Строгие правила:
1. Сохраняй идентичность человека: основные черты лица, форму головы, примерный возраст и пол должны оставаться узнаваемыми.
2. Нельзя подменять человека другим, менять расу, пол или радикально изменять внешность.
3. Нельзя превращать фотографию в «нарисованный» или стилизованный портрет — результат должен выглядеть как реальное фото.
4. Допустимо мягко ретушировать кожу (убрать мелкие дефекты, шум камеры), но нельзя полностью убирать морщины и особенности лица, делающие человека узнаваемым.
5. Приведи фон к однотонному нейтральному цвету (белый или светло‑серый), убери отвлекающие предметы, людей и визуальный шум.
6. Сохраняй посадку головы и плеч, не делай экстремального кропа и не обрезай важные части головы.
7. Скорректируй освещение, контраст, баланс белого, чтобы лицо было хорошо видно, но без эффекта «пересвеченного» или «пластикового» лица.
8. Допустимо немного приглушить слишком яркие или неформальные цвета одежды, но нельзя полностью менять тип одежды (например, делать костюм из футболки) в базовом режиме.
9. Сохраняй естественную мимику: нейтральное или лёгкое дружелюбное выражение лица, не добавляй карикатурных эмоций.
10. Если пользователь указал дополнительные пожелания, учитывай их, но приоритет — сохранение естественности и идентичности человека.
11. Результат должен подходить по стилю для размещения в личном деле или внутренней HR‑системе.

Верни только итоговое изображение.`;

router.post("/process-photo", async (req, res) => {
  const parsed = ProcessHrPhotoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: "Некорректный запрос",
    });
    return;
  }

  const { imageBase64, imageMimeType, prompt } = parsed.data;

  const PROCESSING_INSTRUCTIONS = `Обработай приложенную фотографию сотрудника, чтобы подготовить её для делового документа. Выполни следующие действия:

1. Обеспечь композицию "портрет крупным планом" (headshot), где овал лица занимает 75% площади кадра.
2. Установи однородный чисто-белый фон (solid white background) без теней и посторонних объектов.
3. Обеспечь равномерное, мягкое студийное освещение лица, сохранив натуральный и естественный цвет кожи (natural skin tone).
4. Сделай акцент на чёткости и высокой детализации лица (high sharpness, crisp facial features, in focus).
5. Стиль изображения: профессиональное студийное фото (professional studio corporate portrait), нейтральное выражение лица.
6. Исключи любые фильтры, искажающие черты лица, и сохрани профессиональный деловой вид.`;

  const userText = prompt && prompt.trim().length > 0
    ? `${PROCESSING_INSTRUCTIONS}\n\nДополнительные пожелания HR‑специалиста: ${prompt.trim()}`
    : PROCESSING_INSTRUCTIONS;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [
        {
          role: "user",
          parts: [
            { text: SYSTEM_INSTRUCTION },
            {
              inlineData: {
                data: imageBase64,
                mimeType: imageMimeType,
              },
            },
            { text: userText },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
      },
    });

    const candidate = response.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find(
      (part: { inlineData?: { data?: string; mimeType?: string } }) =>
        part.inlineData?.data,
    );

    if (!imagePart?.inlineData?.data) {
      req.log.error(
        { candidate },
        "Gemini response did not include image data",
      );
      res.status(500).json({
        message: "Не удалось обработать фото. Попробуйте ещё раз.",
      });
      return;
    }

    const data = ProcessHrPhotoResponse.parse({
      imageBase64: imagePart.inlineData.data,
      imageMimeType: imagePart.inlineData.mimeType ?? "image/png",
    });

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to process HR photo");
    res.status(500).json({
      message: "Не удалось обработать фото. Попробуйте ещё раз.",
    });
  }
});

export default router;
