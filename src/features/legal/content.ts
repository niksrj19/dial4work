import type { Lang } from '@/lib/i18n/dictionaries';

/** Who runs dial4work and how to reach them. Change here and every legal page updates. */
export const LEGAL = {
  owner: 'Munni Devi',
  email: 'admin@dial4work.com',
  site: 'www.dial4work.com',
  updated: { en: '4 December 2026', hi: '4 दिसंबर 2026' },
} as const;

export interface LegalSection {
  heading: string;
  paras: string[];
}
export interface LegalDoc {
  title: string;
  intro: string;
  sections: LegalSection[];
}

const e = LEGAL.email;

export const PRIVACY: Record<Lang, LegalDoc> = {
  en: {
    title: 'Privacy Policy',
    intro: `dial4work (${LEGAL.site} and the dial4work app) helps people find local workers and helps workers get work. It is run by ${LEGAL.owner}, India. This policy explains what we collect, why, who can see it, and how you can delete it.`,
    sections: [
      {
        heading: 'What we collect',
        paras: [
          'When you sign in with Google: your name, email address and Google profile picture.',
          'Your mobile number, preferred language (Hindi or English), and the state and city you choose.',
          'If you are a worker: your skills, experience, the area you work in, a short description, your profile photo, the partner agreement you accepted, and your choices about showing your phone number and photo.',
          'If you are a customer: which workers you contacted, and the ratings and reviews you write.',
          'Usage and security data: searches, pages viewed, contact requests, a device ID cookie, your IP address and browser type.',
          'If a worker buys a plan: the order and payment IDs, amount, date and status. Card, UPI and bank details are handled by Razorpay; we never see or store them.',
        ],
      },
      {
        heading: 'Why we use it',
        paras: [
          'To show workers to customers who are looking for them, and to let customers contact them.',
          'To show ratings and reviews so people can choose well.',
          'To send messages you need, such as sign-in codes, plan reminders and new contact alerts, by email or WhatsApp.',
          'To keep the service safe: stop fake accounts, spam and misuse of phone numbers.',
          'To understand demand (for example which work is searched in which area) and improve the service.',
          'To process worker plan payments and keep records that tax law requires.',
        ],
      },
      {
        heading: 'Who can see your information',
        paras: [
          "Workers: your name, photo, skills, experience, work area and ratings are shown to everyone using dial4work. Your phone number is shown to customers only if you allow it (Account → Privacy). You can switch this off at any time.",
          'Customers: workers you contact see your name and area, never your phone number. Your reviews show only your first name.',
          'Our service providers, only to run dial4work: Contabo (servers), Vercel (website hosting), Cloudflare (photo and backup storage), Google (sign-in), Razorpay (payments), Hostinger (email) and Meta (WhatsApp messages).',
          'Government or courts, when the law requires it.',
          'We do not sell your personal information, and we do not show ads.',
        ],
      },
      {
        heading: 'How long we keep it',
        paras: [
          'We keep your information while your account is active.',
          'When you delete your account, your profile, contacts, reviews and activity are deleted at once. Copies in our backups are removed within 30 days.',
          'Payment records are kept for as long as tax law requires, without your name, phone, email or photo.',
        ],
      },
      {
        heading: 'Your choices',
        paras: [
          'See and change your details in Account.',
          'Workers can hide their phone number and photo from customers in Account → Privacy.',
          'Delete your account at any time: Account → Delete my account, or see the "Delete your account" page.',
          `For anything else, such as a copy of your data or a correction, write to ${e}.`,
        ],
      },
      {
        heading: 'Cookies',
        paras: [
          'We use cookies only to keep you signed in, remember your language and city, and recognise your device for security. We do not use advertising or third-party tracking cookies.',
        ],
      },
      {
        heading: 'Security',
        paras: [
          'Your information is kept on secured servers. Sign-in uses Google, and the app keeps your login in protected cookies that page scripts cannot read. No system is perfectly secure, so please tell us at once if you notice anything wrong.',
        ],
      },
      {
        heading: 'Children',
        paras: ['dial4work is for people aged 18 and over. We do not knowingly collect information from children.'],
      },
      {
        heading: 'Changes',
        paras: ['If we change this policy, we will update the date on this page. Big changes will also be shown in the app.'],
      },
      {
        heading: 'Contact and grievances',
        paras: [`Grievance Officer: ${LEGAL.owner}. Email: ${e}. We reply within 7 days.`],
      },
    ],
  },
  hi: {
    title: 'प्राइवेसी पॉलिसी',
    intro: `dial4work (${LEGAL.site} और dial4work ऐप) लोगों को पास के कारीगर खोजने और कारीगरों को काम पाने में मदद करता है। इसे ${LEGAL.owner}, भारत चलाती हैं। इस पॉलिसी में बताया गया है कि हम कौन-सी जानकारी लेते हैं, क्यों लेते हैं, उसे कौन देख सकता है, और आप उसे कैसे हटा सकते हैं।`,
    sections: [
      {
        heading: 'हम कौन-सी जानकारी लेते हैं',
        paras: [
          'Google से साइन इन करने पर: आपका नाम, ईमेल और Google प्रोफ़ाइल फ़ोटो।',
          'आपका मोबाइल नंबर, पसंद की भाषा (हिंदी या अंग्रेज़ी), और आपका चुना हुआ राज्य व शहर।',
          'कारीगर के लिए: आपके काम (स्किल), अनुभव, काम का इलाका, छोटा परिचय, प्रोफ़ाइल फ़ोटो, स्वीकार किया गया पार्टनर एग्रीमेंट, और नंबर व फ़ोटो दिखाने की आपकी पसंद।',
          'ग्राहक के लिए: आपने किन कारीगरों से संपर्क किया, और आपकी दी गई रेटिंग व रिव्यू।',
          'इस्तेमाल और सुरक्षा की जानकारी: खोजें, देखे गए पेज, संपर्क, डिवाइस ID कुकी, IP पता और ब्राउज़र।',
          'कारीगर प्लान ख़रीदें तो: ऑर्डर और पेमेंट ID, रक़म, तारीख़ और स्थिति। कार्ड, UPI और बैंक की जानकारी Razorpay संभालता है; हम उसे न देखते हैं, न रखते हैं।',
        ],
      },
      {
        heading: 'हम इसका इस्तेमाल क्यों करते हैं',
        paras: [
          'कारीगर ढूँढ रहे ग्राहकों को कारीगर दिखाने और उनसे संपर्क करवाने के लिए।',
          'रेटिंग और रिव्यू दिखाने के लिए, ताकि लोग सही चुनाव कर सकें।',
          'ज़रूरी मैसेज भेजने के लिए, जैसे साइन-इन कोड, प्लान की याद और नए संपर्क की सूचना, ईमेल या WhatsApp पर।',
          'सेवा सुरक्षित रखने के लिए: फ़र्ज़ी अकाउंट, स्पैम और नंबरों के ग़लत इस्तेमाल को रोकना।',
          'माँग समझने (जैसे किस इलाके में कौन-सा काम खोजा जाता है) और सेवा बेहतर करने के लिए।',
          'कारीगर प्लान के पेमेंट और टैक्स क़ानून के लिए ज़रूरी रिकॉर्ड रखने के लिए।',
        ],
      },
      {
        heading: 'आपकी जानकारी कौन देख सकता है',
        paras: [
          'कारीगर: आपका नाम, फ़ोटो, काम, अनुभव, इलाका और रेटिंग dial4work इस्तेमाल करने वाले सभी लोग देख सकते हैं। आपका फ़ोन नंबर ग्राहकों को तभी दिखता है जब आप इसकी अनुमति दें (खाता → प्राइवेसी)। आप इसे कभी भी बंद कर सकते हैं।',
          'ग्राहक: जिस कारीगर से आप संपर्क करते हैं, वह आपका नाम और इलाका देखता है, आपका फ़ोन नंबर कभी नहीं। आपके रिव्यू में सिर्फ़ आपका पहला नाम दिखता है।',
          'सिर्फ़ dial4work चलाने के लिए हमारे सर्विस प्रोवाइडर: Contabo (सर्वर), Vercel (वेबसाइट होस्टिंग), Cloudflare (फ़ोटो और बैकअप स्टोरेज), Google (साइन इन), Razorpay (पेमेंट), Hostinger (ईमेल) और Meta (WhatsApp मैसेज)।',
          'सरकार या अदालत, जब क़ानून के अनुसार ज़रूरी हो।',
          'हम आपकी निजी जानकारी बेचते नहीं हैं, और विज्ञापन नहीं दिखाते।',
        ],
      },
      {
        heading: 'हम जानकारी कब तक रखते हैं',
        paras: [
          'जब तक आपका अकाउंट चालू है, तब तक।',
          'अकाउंट डिलीट करने पर आपकी प्रोफ़ाइल, संपर्क, रिव्यू और गतिविधि तुरंत हटा दी जाती है। बैकअप में मौजूद कॉपी 30 दिन के अंदर हट जाती है।',
          'पेमेंट रिकॉर्ड टैक्स क़ानून में ज़रूरी समय तक रखे जाते हैं, लेकिन आपके नाम, फ़ोन, ईमेल या फ़ोटो के बिना।',
        ],
      },
      {
        heading: 'आपके विकल्प',
        paras: [
          'अपनी जानकारी "खाता" में देखें और बदलें।',
          'कारीगर "खाता → प्राइवेसी" में ग्राहकों से अपना नंबर और फ़ोटो छिपा सकते हैं।',
          'अपना अकाउंट कभी भी डिलीट करें: खाता → मेरा अकाउंट डिलीट करें, या "अकाउंट डिलीट करें" पेज देखें।',
          `किसी और बात के लिए, जैसे अपनी जानकारी की कॉपी या कोई सुधार, ${e} पर लिखें।`,
        ],
      },
      {
        heading: 'कुकीज़',
        paras: [
          'हम कुकीज़ सिर्फ़ आपको साइन इन रखने, आपकी भाषा और शहर याद रखने, और सुरक्षा के लिए आपका डिवाइस पहचानने में इस्तेमाल करते हैं। हम विज्ञापन या बाहरी ट्रैकिंग कुकीज़ इस्तेमाल नहीं करते।',
        ],
      },
      {
        heading: 'सुरक्षा',
        paras: [
          'आपकी जानकारी सुरक्षित सर्वर पर रखी जाती है। साइन इन Google से होता है, और ऐप आपका लॉगिन सुरक्षित कुकीज़ में रखता है जिन्हें पेज की स्क्रिप्ट नहीं पढ़ सकती। कोई भी सिस्टम पूरी तरह सुरक्षित नहीं होता, इसलिए कुछ ग़लत दिखे तो हमें तुरंत बताएँ।',
        ],
      },
      {
        heading: 'बच्चे',
        paras: ['dial4work 18 साल और उससे ज़्यादा उम्र के लोगों के लिए है। हम जानबूझकर बच्चों की जानकारी नहीं लेते।'],
      },
      {
        heading: 'बदलाव',
        paras: ['अगर हम यह पॉलिसी बदलते हैं, तो इस पेज पर तारीख़ बदल देंगे। बड़े बदलाव ऐप में भी बताए जाएँगे।'],
      },
      {
        heading: 'संपर्क और शिकायत',
        paras: [`शिकायत अधिकारी: ${LEGAL.owner}। ईमेल: ${e}। हम 7 दिन के अंदर जवाब देते हैं।`],
      },
    ],
  },
};

export const TERMS: Record<Lang, LegalDoc> = {
  en: {
    title: 'Terms of Use',
    intro: `These terms apply when you use dial4work (${LEGAL.site} and the app), run by ${LEGAL.owner}, India. By using dial4work you agree to them.`,
    sections: [
      {
        heading: 'What dial4work does',
        paras: [
          'dial4work lists local workers and lets customers contact them. We are not a party to any work agreement: price, timing, quality and payment for the work are agreed directly between the customer and the worker.',
          'We do not employ the workers and cannot guarantee their work. Check ratings and talk clearly before hiring.',
        ],
      },
      {
        heading: 'Your account',
        paras: [
          'You must be 18 or older. Give true information and keep your Google account secure.',
          'Workers must only list skills they actually have, and accept the worker partner agreement.',
        ],
      },
      {
        heading: 'Not allowed',
        paras: [
          'Fake profiles or reviews, harassment, abuse or threats.',
          "Using workers' or customers' phone numbers for anything other than the work you contacted them about, including spam or selling the numbers.",
          'Trying to break, overload or misuse the service.',
          'We may suspend or remove accounts that break these rules.',
        ],
      },
      {
        heading: 'Worker plans',
        paras: [
          'Workers get a number of free customer contacts. After that, a paid plan keeps their profile visible for the period bought. Prices are shown in the app before you pay.',
          `Payments are processed by Razorpay. If something went wrong with a payment, write to ${e}; refunds are reviewed case by case.`,
        ],
      },
      {
        heading: 'Limits of our responsibility',
        paras: [
          'dial4work is provided as it is. We are not responsible for the work done, any dispute between customers and workers, or losses arising from it, to the extent the law allows.',
        ],
      },
      {
        heading: 'Changes and law',
        paras: [
          'We may update these terms and will change the date on this page. These terms are governed by the laws of India.',
          `Questions: ${e}.`,
        ],
      },
    ],
  },
  hi: {
    title: 'इस्तेमाल की शर्तें',
    intro: `ये शर्तें dial4work (${LEGAL.site} और ऐप) इस्तेमाल करने पर लागू होती हैं, जिसे ${LEGAL.owner}, भारत चलाती हैं। dial4work इस्तेमाल करके आप इन शर्तों को मानते हैं।`,
    sections: [
      {
        heading: 'dial4work क्या करता है',
        paras: [
          'dial4work पास के कारीगरों की सूची दिखाता है और ग्राहकों को उनसे संपर्क करने देता है। काम के किसी समझौते में हम शामिल नहीं हैं: काम की क़ीमत, समय, क्वालिटी और भुगतान ग्राहक और कारीगर आपस में तय करते हैं।',
          'कारीगर हमारे कर्मचारी नहीं हैं और हम उनके काम की गारंटी नहीं देते। काम देने से पहले रेटिंग देखें और साफ़ बात करें।',
        ],
      },
      {
        heading: 'आपका अकाउंट',
        paras: [
          'आपकी उम्र 18 साल या उससे ज़्यादा होनी चाहिए। सही जानकारी दें और अपना Google अकाउंट सुरक्षित रखें।',
          'कारीगर वही काम लिखें जो वे सच में करते हैं, और कारीगर पार्टनर एग्रीमेंट स्वीकार करें।',
        ],
      },
      {
        heading: 'क्या मना है',
        paras: [
          'फ़र्ज़ी प्रोफ़ाइल या रिव्यू, परेशान करना, गाली-गलौज या धमकी।',
          'कारीगरों या ग्राहकों के नंबर को उस काम के अलावा किसी और चीज़ के लिए इस्तेमाल करना, जैसे स्पैम या नंबर बेचना।',
          'सेवा को तोड़ने, उस पर ज़्यादा बोझ डालने या ग़लत इस्तेमाल की कोशिश।',
          'इन नियमों को तोड़ने वाले अकाउंट हम बंद या हटा सकते हैं।',
        ],
      },
      {
        heading: 'कारीगर प्लान',
        paras: [
          'कारीगरों को कुछ ग्राहक संपर्क मुफ़्त मिलते हैं। उसके बाद पेड प्लान से ख़रीदी गई अवधि तक प्रोफ़ाइल दिखती रहती है। पेमेंट से पहले क़ीमत ऐप में दिखाई जाती है।',
          `पेमेंट Razorpay से होता है। पेमेंट में कोई गड़बड़ी हो तो ${e} पर लिखें; रिफ़ंड हर मामले को देखकर तय किया जाता है।`,
        ],
      },
      {
        heading: 'हमारी ज़िम्मेदारी की सीमा',
        paras: [
          'dial4work जैसा है वैसा दिया जाता है। क़ानून जहाँ तक अनुमति देता है, किए गए काम, ग्राहक और कारीगर के बीच विवाद, या उससे हुए नुक़सान के लिए हम ज़िम्मेदार नहीं हैं।',
        ],
      },
      {
        heading: 'बदलाव और क़ानून',
        paras: ['हम ये शर्तें बदल सकते हैं और इस पेज पर तारीख़ बदल देंगे। ये शर्तें भारत के क़ानून के अनुसार हैं।', `सवाल: ${e}।`],
      },
    ],
  },
};
