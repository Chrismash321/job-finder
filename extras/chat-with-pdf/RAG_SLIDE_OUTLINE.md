# Chat with PDF — Class Slide Outline (1 page)

## Slide title
**Chat with PDF: Retrieval-Augmented Generation (RAG) in Action**

---

### 1. The problem (15 sec)
- Plain ChatGPT answers from training data — it can **hallucinate**
- It does **not** know *your* PDF unless you give it the content
- **Question:** How do we make an LLM answer only from a document?

### 2. What is RAG? (30 sec)
**Retrieval-Augmented Generation** = find relevant text first, then generate an answer.

```
PDF  →  Chunks  →  Embeddings  →  Vector DB
                                      ↓
User question → Embed query → Retrieve top-k chunks → LLM answer
```

| Step | Meaning |
|------|---------|
| **Chunk** | Split the PDF into small pieces of text |
| **Embed** | Turn text into vectors (numbers that capture meaning) |
| **Retrieve** | Find chunks most similar to the question |
| **Generate** | LLM answers using those chunks as context |

### 3. Live demo (2–3 min)
1. Paste OpenAI API key
2. Upload: `Introduction to Support Vector Machine.pdf`
3. Ask: *“What is a support vector machine?”*
4. Ask something **not** in the PDF → show grounding / limits
5. Point at code: `app.add()` = index · `app.chat()` = retrieve + answer

### 4. Why it matters (20 sec)
- Grounds answers in **your** sources
- Reduces hallucinations
- Used in: school notes Q&A, company docs, research papers, customer support

### 5. Closing line
> “RAG doesn’t make the model smarter — it makes it **informed**.”

---

**Repo:** [awesome-llm-apps → Chat with PDF](https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/advanced_llm_apps/chat_with_X_tutorials/chat_with_pdf)  
**Stack:** Streamlit · Embedchain · OpenAI embeddings · Chroma vector DB
