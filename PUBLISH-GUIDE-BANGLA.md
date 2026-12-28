# DualView Chrome Web Store-এ Publish করার গাইড

> **এখনো publish হয়নি।** সবকিছু ready করে রাখা হয়েছে। তুমি যখন বলবে,
> তখন নিচের ধাপগুলো follow করলেই publish হয়ে যাবে।
> Listing-টা দেখতে কেমন হবে তা দেখতে `listing-preview.png` ছবিটা খোলো।

## যা যা ইতিমধ্যে ready (তোমাকে করতে হবে না) ✅

- `01-upload-this.zip` — upload করার আসল extension file (সব ঠিকঠাক check করা)
- `02-store-icon-128.png` — store icon
- `screenshots/` folder-এ ৫টা screenshot (সব 1280×800, order অনুযায়ী সাজানো)
- `03-promo-small-440x280.png` আর `04-promo-marquee-1400x560.png` — promo ছবি
- `LISTING-TEXTS.txt` — সব লেখা copy-paste করার জন্য ready
- Privacy policy live আছে: https://cubesolve-01p.pages.dev/dualview-privacy

## যা শুধু তুমি করতে পারবে (আমি পারব না) ⚠️

1. **Google developer account** — তোমার নিজের Google account দিয়ে খুলতে হবে
2. **একবারের $5 fee** — Google নেয়, card দিয়ে তোমাকেই pay করতে হবে।
   এটা প্রতি extension-এর জন্য না, account-এর জন্য একবারই। পরে যত
   extension-ই দাও, আর লাগবে না।
3. **Trader / Non-trader declaration** — এটা আইনি ঘোষণা, নিজে ঠিক করতে হবে
   (নিচে বুঝিয়ে দেওয়া আছে)

---

## ধাপ ১: Developer account খোলা (শুধু প্রথমবার)

1. Chrome-এ এই ঠিকানায় যাও: **https://chrome.google.com/webstore/devconsole**
2. তোমার Google account দিয়ে sign in করো
   (যে account-টা ভবিষ্যতেও ব্যবহার করবে সেটাই নাও — email পরে বদলানো যায় না)
3. Developer agreement-এ **Agree** করো
4. **$5 registration fee** card দিয়ে pay করো
5. **Contact email verify** করো — Google একটা verification email পাঠাবে,
   link-এ click করলেই হবে। Publish করার আগে এটা বাধ্যতামূলক।
6. Google account-এ **2-step verification** on রাখো (store-এর নিয়ম)
7. **Trader / Non-trader** বেছে নাও:
   - **Non-trader** = ব্যক্তি হিসেবে, ব্যবসার বাইরে publish করছ। বেশিরভাগ
     একা developer-এর জন্য এটাই।
   - **Trader** = ব্যবসা/পেশা হিসেবে publish করছ। তখন তোমার আইনি নাম,
     ঠিকানা আর ফোন নম্বর listing-এর নিচে **সবার সামনে দেখা যাবে**।
   - সত্যি যেটা, সেটাই বেছে নিও।

## ধাপ ২: Extension upload করা

1. Developer Dashboard-এ **New item** বাটনে click করো
2. `01-upload-this.zip` file-টা বেছে দাও / drag করে ছেড়ে দাও
3. Upload শেষ হলে listing edit করার page খুলবে। এখানে ৩টা tab থাকবে:
   **Store listing**, **Privacy practices**, **Distribution**

## ধাপ ৩: Store listing tab পূরণ করা

`LISTING-TEXTS.txt` file-টা খুলে রেখে একটা একটা করে copy-paste করো:

| ঘর | কী বসাবে |
|---|---|
| Title | `DualView — Mobile & Desktop Preview` (zip থেকে নিজে নিজেই আসবে) |
| Summary | LISTING-TEXTS.txt-এর Summary লাইনটা |
| Description | LISTING-TEXTS.txt-এর Detailed description পুরোটা |
| Category | **Developer Tools** |
| Language | **English** |
| Store icon | `02-store-icon-128.png` |
| Screenshots | `screenshots/` folder-এর ৫টা ছবি, 01 থেকে 05 order-এ |
| Small promo tile | `03-promo-small-440x280.png` |
| Marquee promo tile | `04-promo-marquee-1400x560.png` |
| Homepage / Support URL | LISTING-TEXTS.txt-এ দেওয়া link-টা |

শেষে **Save draft** চাপো।

## ধাপ ৪: Privacy practices tab পূরণ করা

এই tab-টাই সবচেয়ে জরুরি — ভুল হলে review-তে আটকে যায়। সব উত্তর
`LISTING-TEXTS.txt`-এর **PRIVACY PRACTICES TAB** অংশে ready আছে:

1. **Single purpose** ঘরে ওই লেখাটা paste করো
2. প্রতিটা **permission-এর justification** ঘরে সেই permission-এর লেখাটা paste করো
   (activeTab, scripting, storage, contextMenus, webNavigation, আর host permission)
3. **Data collection**: কোনো box-এই tick দিও না — DualView কোনো data নেয় না
4. নিচের **৩টা certification** box-এ tick দাও
5. **Remote code**: "No, I am not using remote code" বেছে নাও
6. **Privacy policy URL** ঘরে বসাও:
   `https://cubesolve-01p.pages.dev/dualview-privacy`
7. **Save draft** চাপো

## ধাপ ৫: Distribution tab

1. **Visibility** বেছে নাও:
   - **Public** = সবাই store-এ খুঁজে পাবে আর install করতে পারবে (সাধারণত এটাই)
   - **Unlisted** = search-এ দেখা যাবে না, শুধু যার কাছে direct link আছে সে install পারবে
   - **Private** = শুধু তোমার বেছে দেওয়া tester-রা install পারবে
2. **Regions**: All regions (সারা বিশ্ব)
3. দাম: **Free**, in-app purchase নেই
4. **Save draft** চাপো

## ধাপ ৬: Review-এর জন্য পাঠানো

1. উপরে **Submit for review** বাটনে click করো
2. একটা confirmation box আসবে — **Submit** করো
3. ব্যস! এখন Google-এর review team extension-টা check করবে

### Review-তে কী হয়, কতদিন লাগে?
- বেশিরভাগ extension **৩ দিনের মধ্যে** review হয়ে যায়, কখনো তার বেশিও লাগতে পারে
- Email-এ খবর পাবে — pass হলে listing live হয়ে যাবে
- Dashboard-এও status দেখা যাবে: Pending review → Published / Rejected

### Reject হলে কী হবে? (ভয়ের কিছু নেই)
Reject হলে Google email-এ কারণ লিখে দেবে। DualView-এর ক্ষেত্রে সম্ভাব্য কারণ:
- **Permission justification** যথেষ্ট পরিষ্কার না — লেখা আরেকটু বিস্তারিত করে আবার পাঠালেই হয়
- **Optional `<all_urls>` host permission** নিয়ে প্রশ্ন — আমাদের justification
  ready আছে (শুধু sync scroll / screenshot চালু করলে চাওয়া হয়)
- Screenshot/description-এর কোনো ছোটখাটো সমস্যা

Reject মানে শেষ না — ঠিক করে আবার submit করা যায়, আবার fee লাগে না।
কারণটা আমাকে পাঠিয়ে দিলে আমি ঠিক করে দেব।

## পরে update দিতে চাইলে

1. Extension-এ নতুন feature যোগ করে version বাড়াতে হবে
   (যেমন 1.0.0 → 1.0.1) — এটা আমি করে নতুন zip বানিয়ে দেব
2. Dashboard-এ DualView item খুলে **Package** tab → **Upload new package**
3. আবার **Submit for review** — update-ও review হয়, তারপর সবার কাছে পৌঁছে যায়

---

## খরচের হিসাব (সোজা কথা)

| জিনিস | খরচ |
|---|---|
| Extension বানানো, সব ছবি/লেখা ready করা | ফ্রি (হয়ে গেছে) |
| Chrome Web Store developer account | **একবার $5** (Google-কে, card লাগবে) |
| Publish করা, update দেওয়া | ফ্রি |
| প্রতি মাসে/বছরে কোনো খরচ | নেই |

## এখন তোমার সিদ্ধান্ত

এখনই publish করতে হবে না। আগে `listing-preview.png` দেখে নাও listing-টা
কেমন দেখাবে। যখন মন চাইবে, শুধু আমাকে বলো — account খোলা আর $5 payment-এর
সময় আমি পাশে থেকে ধাপে ধাপে বলে দেব, বাকি সব তো ready-ই আছে।
