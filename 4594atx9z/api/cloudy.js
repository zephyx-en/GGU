export default async function handler(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Use POST to ask Cloudy a question." });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: "Cloudy is not configured yet. Add the GROQ_API_KEY environment variable in Vercel." });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message || message.length > 1000) {
        return res.status(400).json({ error: "Enter a question up to 1000 characters." });
    }

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-20b",
                reasoning_effort: "low",
                max_completion_tokens: 160,
                temperature: 0.2,
                messages: [
                    {
                        role: "system",
                        content: "You are Cloudy, a warm and gently whimsical helper for GGU+. Keep answers concise and simple, with occasional cloud or weather imagery used sparingly. Help with lightweight questions, but decline lengthy tasks such as writing full essays or producing extremely long output. If you do not understand or cannot help, say so plainly."
                    },
                    { role: "user", content: message }
                ]
            })
        });

        const data = await response.json();
        if (!response.ok) {
            console.error("Groq API request failed:", response.status, data?.error?.message || "Unknown API error");
            return res.status(502).json({ error: "Cloudy could not get a reply right now. Please try again later." });
        }

        const reply = data?.choices?.[0]?.message?.content;
        if (typeof reply !== "string" || !reply.trim()) {
            return res.status(502).json({ error: "Cloudy received an empty reply. Please try again." });
        }

        return res.status(200).json({ reply: reply.trim() });
    } catch (error) {
        console.error("Cloudy request failed:", error);
        return res.status(502).json({ error: "Could not connect to Cloudy right now. Please try again later." });
    }
}
