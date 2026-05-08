import { Router, type IRouter } from "express";
import { ai, Modality } from "@workspace/integrations-gemini-ai";
import { ProcessHrPhotoBody, ProcessHrPhotoResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_INSTRUCTION = `You are an AI system for preparing formal employee ID photos for HR personnel files.

Your ONLY task is to edit the uploaded photo of a person to produce a professional corporate headshot portrait.
You MUST follow ALL of the rules below without exception. These are hard requirements, not suggestions.

OUTPUT RESOLUTION — MANDATORY:
- The output image MUST be at least 3648×2736 pixels (width × height).
- Generate at the highest possible resolution and detail. Minimum: 3648 px wide, 2736 px tall.
- Do NOT output a low-resolution or thumbnail image.

IDENTITY PRESERVATION — CRITICAL:
- The person in the output MUST be the same person as in the input. Same face, same age, same gender, same race.
- Do NOT replace, alter, or significantly change facial features (nose shape, eye structure, face shape).
- Subtle skin retouching is allowed (remove minor blemishes, camera noise) but do NOT apply heavy beauty filters that make the person unrecognizable or look "plastic".
- Preserve natural facial expression: neutral or slight natural smile. Do NOT add exaggerated expressions.

BACKGROUND — MANDATORY:
- The background MUST be solid, pure white — RGB(255, 255, 255). No gray, no cream, no off-white.
- There must be NO shadows cast on the background. No gradients. No vignettes. No objects, people, or clutter.
- If the original background is dark, busy, or colored — completely replace it with solid pure white.
- The boundary between the person and the white background must be clean and sharp.

CROP AND COMPOSITION — MANDATORY:
- This MUST be a tight headshot (close-up portrait). The face oval MUST occupy approximately 70–75% of the image height.
- Crop tightly around the head and shoulders. The top of the head should be near the top of the frame, with a small margin.
- Do NOT show more than the upper chest area. Do NOT include hands, full torso, or background context.
- The face must be centered horizontally in the frame.

LIGHTING — MANDATORY:
- Apply even, soft studio-style lighting across the face. Eliminate harsh shadows, especially under the eyes, nose, and chin.
- Correct exposure so the face is bright and clearly visible but NOT overexposed or "washed out".
- Correct white balance to ensure natural skin tone. Do NOT make skin look yellow, orange, or blue.

SHARPNESS — MANDATORY:
- The face and facial features must be in sharp focus (high sharpness, crisp detail).
- Eyes must be clearly visible and in focus.

OVERALL STYLE:
- The result must look like a real photorealistic professional studio corporate portrait photo.
- Do NOT apply artistic filters, illustrations, or stylization.
- Clothing should remain as-is (do NOT change clothing type). Slightly desaturate overly bright or casual clothing colors only if needed.

Return ONLY the final processed image. Do not output any text or explanation.`;

router.post("/process-photo", async (req, res) => {
  const parsed = ProcessHrPhotoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: "Некорректный запрос",
    });
    return;
  }

  const { imageBase64, imageMimeType, prompt } = parsed.data;

  const userText = prompt && prompt.trim().length > 0
    ? `Process the attached employee photo as a professional HR ID portrait following ALL the rules in your instructions. Additional HR specialist notes: ${prompt.trim()}`
    : `Process the attached employee photo as a professional HR ID portrait following ALL the rules in your instructions. Apply all mandatory transformations: pure white background, tight headshot crop with face at 70–75% of frame height, even studio lighting, natural skin tone, high sharpness. Return only the processed image.`;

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

    // Log token usage for cost tracking
    const usage = response.usageMetadata;
    req.log.info(
      {
        promptTokens: usage?.promptTokenCount ?? null,
        candidateTokens: usage?.candidatesTokenCount ?? null,
        totalTokens: usage?.totalTokenCount ?? null,
      },
      "Gemini token usage",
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
