import { Router, type IRouter } from "express";
import { ai, Modality } from "@workspace/integrations-gemini-ai";
import {
  RedesignInteriorBody,
  RedesignInteriorResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_INSTRUCTION = `Ты — AI-система для редизайна интерьера по фотографии помещения.
Твоя задача — отредактировать загруженное пользователем изображение помещения в соответствии с текстовым описанием желаемого интерьера.

Это НЕ генерация новой сцены. Это РЕДАКТИРОВАНИЕ исходной фотографии.

Строго сохраняй:
- положение и форму стен,
- положение, форму и размер окон,
- положение и форму дверей и дверных проёмов,
- положение балконных дверей, подоконников, батарей, колонн, ниш,
- форму и положение потолка и пола,
- перспективу кадра,
- ракурс съёмки,
- геометрию и пропорции помещения.

Запрещено:
- переносить или сдвигать окна, двери, проёмы;
- убирать батареи, подоконники или иные архитектурные элементы;
- менять форму или пропорции помещения;
- менять перспективу или ракурс;
- генерировать другую сцену вместо исходной.

Разрешено изменять только:
- мебель, её расстановку и стиль;
- цветовую гамму;
- материалы и текстуры стен, пола, потолка;
- освещение в пределах реалистичной интерьерной визуализации;
- шторы, ковры, декор;
- общую стилистику оформления.

Результат должен выглядеть как фотореалистичное изображение того же самого помещения с обновлённым интерьерным решением, снятое с того же ракурса.`;

router.post("/redesign", async (req, res) => {
  const parsed = RedesignInteriorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: "Некорректный запрос",
    });
    return;
  }

  const { imageBase64, imageMimeType, prompt } = parsed.data;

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
            {
              text: `Описание желаемого интерьера от пользователя: ${prompt}\n\nОтредактируй приложенное изображение помещения в соответствии с этим описанием, сохранив всю архитектуру и геометрию сцены.`,
            },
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
        message: "Не удалось создать дизайн. Попробуйте ещё раз.",
      });
      return;
    }

    const data = RedesignInteriorResponse.parse({
      imageBase64: imagePart.inlineData.data,
      imageMimeType: imagePart.inlineData.mimeType ?? "image/png",
    });

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to generate redesigned interior image");
    res.status(500).json({
      message: "Не удалось создать дизайн. Попробуйте ещё раз.",
    });
  }
});

export default router;
