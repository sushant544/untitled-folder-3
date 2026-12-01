module.exports = async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const question = request.body?.question;
    if (typeof question !== 'string' || !question.trim()) {
      return response.status(400).json({ error: 'Please enter a question.' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return response.status(503).json({
        error: 'OPENAI_API_KEY is missing. Add it to the Vercel project environment variables.'
      });
    }

    const openAIResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        input: question.trim(),
        instructions: 'Answer clearly and briefly. Do not invent sources.'
      })
    });

    const result = await openAIResponse.json();
    if (!openAIResponse.ok) {
      return response.status(openAIResponse.status).json({
        error: result.error?.message || 'OpenAI request failed.'
      });
    }

    const answer = result.output_text || (result.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === 'output_text' && item.text)
      .map(item => item.text)
      .join('\n')
      .trim();

    return response.status(200).json({
      answer: answer || 'The model returned no answer.'
    });
  } catch (error) {
    console.error('Ask API error:', error);
    return response.status(500).json({ error: 'The question could not be processed.' });
  }
}
