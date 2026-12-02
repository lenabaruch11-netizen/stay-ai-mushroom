export async function onRequestPost(context) {
  try {
    const { message, history } = await context.request.json();

    if (typeof message !== "string" || !message.trim() || message.length > 2000) {
      return Response.json({ error: "Invalid message" }, { status: 400 });
    }

    const key = context.env.GEMINI_API_KEY;

    if (!key) {
      return Response.json({ error: "Missing API key" }, { status: 500 });
    }

    const prompt = `
You are STAY AI, a virtual concierge at MushRoom Hotel.
This is a student demonstration, not a real hotel system.
Respond in the guest's language.
Be friendly, professional and concise.
Never invent hotel policies, prices or opening hours.
If information is unavailable, refer the guest to reception.
For requests such as towels, cleaning, repairs or room service,
use action "request".
For ordinary questions use action "none".
Never claim that staff received or completed a request.
Do not request personal or payment information.

Return only a JSON object with these fields:
reply: string,
action: "request" or "none",
category: string,
summary: string,
room: string.

Conversation history:
${JSON.stringify(history || []).slice(0, 8000)}

Guest message:
${message}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3
          }
        })
      }
    );

    if (!response.ok) {
      return Response.json(
        { error: "Gemini unavailable" },
        { status: 502 }
      );
    }

    const result = await response.json();
    const text = result.candidates[0].content.parts[0].text;
    return Response.json(JSON.parse(text));

  } catch {
    return Response.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}
