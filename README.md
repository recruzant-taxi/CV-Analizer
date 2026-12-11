# CV–JD Matcher

Ek JD aur bahut saare CVs upload karo, select karo, Match dabao: har CV ka score aata hai aur kisi bhi candidate ki PDF ya Word report download ho jaati hai.

Ye ek hi file (`index.html`) hai. Kisi server ya installation ki zaroorat nahi.

## GitHub par deploy (bina code ke, 5 minute)

1. https://github.com par login karo, upar **+** > **New repository** dabao.
2. Naam do (jaise `cv-jd-matcher`), **Public** rakho, **Create repository** dabao.
3. Repo me **uploading an existing file** link dabao, is folder ki `index.html` (aur chaho to `README.md`) drag-drop karo, **Commit changes** dabao.
4. **Settings > Pages** me jao. **Source** me *Deploy from a branch* chuno, branch `main` aur folder `/ (root)`, **Save** dabao.
5. 1-2 minute baad page par link dikhega: `https://<aapka-username>.github.io/cv-jd-matcher/`

## AI key kaise lagayein

Page par **AI provider and API key** section khulega. Provider chuno, apni key paste karo.

| Provider | Key kahan se milegi |
|---|---|
| Google Gemini | https://aistudio.google.com/apikey (free tier mil sakta hai) |
| OpenAI (ChatGPT) | https://platform.openai.com/api-keys |
| Anthropic Claude | https://console.anthropic.com |

- Model naam editable hai. Provider naya model de to wahi likh do.
- Key sirf aapke browser me rehti hai aur seedhe provider ko jaati hai. "Remember key" tick karoge to isi device par save hogi.

## Zaroori suraksha baatein

- Apni key kabhi `index.html` me likh kar GitHub par upload mat karo.
- Public link dusron ko do to woh apni key lagayenge. Agar team ke liye bina key ke chalana hai, to key ko ek chhote proxy (jaise Cloudflare Worker) ke peeche rakho. Uske liye alag se banwa sakte ho.
- CV me personal data hota hai. Jis provider ko bhej rahe ho, uski privacy policy dekh lo.

## Limits

- Scanned (image wali) PDF ka text nahi padha jaata. Text-based CV chahiye.
- Score screening me madad ke liye hai. "Not evidenced" ka matlab CV me nahi dikha, ye nahi ki candidate me skill nahi hai.
- PDF report me sirf Latin akshar aate hain (Hindi/Devanagari naam PDF me nahi dikhenge). Word report me dikhte hain.
