import React, { useEffect, useState } from "react";
import { PDFDocument, degrees, rgb } from "pdf-lib";
import JSZip from "jszip";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker } from "tesseract.js";

import createModule from "@soulehshaikh99/qpdf-wasm";
import wasmUrl from "@soulehshaikh99/qpdf-wasm/dist/qpdf.wasm?url";

import { createQpdfImageStreams } from "@lipoe/browser-qpdf";
import qpdfImageWasmUrl from "@lipoe/browser-qpdf/qpdf-image-stream.wasm?url";

import {
  FileText, Files, Scissors, Minimize2, Image, RotateCw,
  ShieldCheck, Unlock, FileType, ArrowRight, UploadCloud,
  Zap, Lock, Globe, Menu, X, Download, CheckCircle2, RefreshCw,
  Trash2, GripVertical, Search, Layers
} from "lucide-react";

import "./style.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const tools = [
  { name: "Merge PDF", desc: "Combine multiple PDF files into one.", icon: Files, target: "merge", active: true },
  { name: "Split PDF", desc: "Separate pages into individual files.", icon: Scissors, target: "split", active: true },
  { name: "Compress PDF", desc: "Reduce PDF file size easily.", icon: Minimize2, target: "compress", active: true },
  { name: "PDF to Word", desc: "Convert PDF documents into Word.", icon: FileText },
  { name: "PDF to PowerPoint", desc: "Convert PDF pages into slides.", icon: FileText },
  { name: "PDF to Excel", desc: "Extract PDF tables into Excel.", icon: FileText },
  { name: "Word to PDF", desc: "Convert Word documents into PDF.", icon: FileText },
  { name: "PowerPoint to PDF", desc: "Convert presentations into PDF.", icon: FileText },
  { name: "Excel to PDF", desc: "Convert Excel spreadsheets into PDF.", icon: FileText },
  { name: "Edit PDF", desc: "Edit text and content in PDF files.", icon: FileText },
  { name: "PDF to JPG", desc: "Convert PDF pages into images.", icon: Image, target: "pdf-to-jpg", active: true },
  { name: "JPG to PDF", desc: "Turn images into PDF files.", icon: FileType, target: "jpg-to-pdf", active: true },
  { name: "Sign PDF", desc: "Add your signature to a PDF.", icon: ShieldCheck },
  { name: "Watermark PDF", desc: "Add a watermark to PDF pages.", icon: FileText, ready: true },
  { name: "Rotate PDF", desc: "Rotate PDF pages in seconds.", icon: RotateCw, target: "rotate", active: true },
  { name: "HTML to PDF", desc: "Convert web pages and HTML into PDF.", icon: Globe },
  { name: "Unlock PDF", desc: "Remove PDF restrictions.", icon: Unlock, target: "unlock", active: true },
  { name: "Protect PDF", desc: "Secure your PDF documents.", icon: ShieldCheck, target: "protect", active: true },
  { name: "Organize PDF", desc: "Reorder or remove PDF pages.", icon: Files, target: "organize", active: true },
  { name: "PDF to PDF/A", desc: "Convert documents to PDF/A format.", icon: FileType },
  { name: "Repair PDF", desc: "Try to repair damaged PDF documents.", icon: ShieldCheck, target: "repair", active: true },
  { name: "Add Page Numbers", desc: "Add page numbers to your PDF.", icon: FileText, ready: true },
  { name: "OCR PDF", desc: "Recognize text inside scanned PDF files.", icon: Search, target: "ocr", active: true },
  { name: "Compare PDF", desc: "Compare two PDF documents.", icon: Files },
  { name: "Redact PDF", desc: "Hide sensitive information in a PDF.", icon: Lock },
  { name: "Crop PDF", desc: "Crop PDF page margins.", icon: FileType, ready: true },
  { name: "Resize PDF", desc: "Change the size of PDF pages.", icon: FileType, ready: true },
  { name: "Remove Pages", desc: "Delete unwanted pages from a PDF.", icon: Trash2, ready: true },
  { name: "Extract Pages", desc: "Extract selected pages from a PDF.", icon: FileText, target: "extract", active: true },
  { name: "Flatten PDF", desc: "Convert PDF pages into flattened images.", icon: Layers, target: "flatten", active: true },
  { name: "Extract Images", desc: "Extract images embedded in a PDF.", icon: Image },
  { name: "Edit Metadata", desc: "Edit PDF title and document details.", icon: FileText },
];

function App() {
  const [files, setFiles] = useState([]);
  const [toolSearch, setToolSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [toolPageSlug, setToolPageSlug] = useState(() => window.location.pathname.match(/^\/tools\/([^/]+)\/?$/)?.[1] || "");
  const [selectedTool, setSelectedTool] = useState(() => {
    const slug = window.location.pathname.match(/^\/tools\/([^/]+)\/?$/)?.[1];
    return slug ? tools.find(tool => tool.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === slug) || null : null;
  });
  const [newToolFile, setNewToolFile] = useState(null);
  const [newToolResult, setNewToolResult] = useState(null);
  const [newToolError, setNewToolError] = useState("");
  const [toolOption, setToolOption] = useState("");
  const [toolOption2, setToolOption2] = useState("");
  const [compareFile, setCompareFile] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    try { return localStorage.getItem("kivpdf-language") || "English"; }
    catch { return "English"; }
  });

  const languages = [
    ["English", "English"], ["Español", "Spanish"], ["Français", "French"],
    ["Deutsch", "German"], ["Italiano", "Italian"], ["Português", "Portuguese"],
    ["日本語", "Japanese"], ["Русский", "Russian"], ["한국어", "Korean"],
    ["中文 (简体)", "Simplified Chinese"], ["中文 (繁體)", "Traditional Chinese"],
    ["العربية", "Arabic"], ["Български", "Bulgarian"],
    ["Català", "Catalan"], ["Nederlands", "Dutch"], ["Ελληνικά", "Greek"],
    ["हिन्दी", "Hindi"], ["Bahasa Indonesia", "Indonesian"],
    ["Bahasa Melayu", "Malay"], ["Polski", "Polish"], ["Svenska", "Swedish"],
    ["ภาษาไทย", "Thai"], ["Türkçe", "Turkish"], ["Українська", "Ukrainian"],
    ["Tiếng Việt", "Vietnamese"], ["Kiswahili", "Swahili"]
  ];


  const translations = {
    "Español": {"All PDF tools":"Todas las herramientas PDF","Choose a tool to get started, or search by name to find the right PDF task.":"Elige una herramienta o busca la tarea PDF que necesitas.","Search PDF tools...":"Buscar herramientas PDF...","Available":"Disponible","Coming soon":"Próximamente","Choose a PDF file":"Elegir un archivo PDF","Choose PDF File":"Elegir archivo PDF","Back to tools":"Volver a las herramientas","Privacy First":"Privacidad ante todo","Lightning Fast":"Muy rápido","Anywhere Access":"Acceso desde cualquier lugar","PDF work made effortless.":"Trabajar con PDF nunca fue tan fácil.","Simple PDF tools for everyone.":"Herramientas PDF sencillas para todos.","WHY KIVPDF?":"¿POR QUÉ KIVPDF?","ADVERTISEMENT":"PUBLICIDAD"},
    "Français": {"All PDF tools":"Tous les outils PDF","Choose a tool to get started, or search by name to find the right PDF task.":"Choisissez un outil ou recherchez la tâche PDF souhaitée.","Search PDF tools...":"Rechercher des outils PDF...","Available":"Disponible","Coming soon":"Bientôt disponible","Choose a PDF file":"Choisir un fichier PDF","Choose PDF File":"Choisir un fichier PDF","Back to tools":"Retour aux outils","Privacy First":"La confidentialité avant tout","Lightning Fast":"Ultra rapide","Anywhere Access":"Accès partout","PDF work made effortless.":"Le PDF en toute simplicité.","Simple PDF tools for everyone.":"Des outils PDF simples pour tous.","WHY KIVPDF?":"POURQUOI KIVPDF ?","ADVERTISEMENT":"PUBLICITÉ"},
    "Deutsch": {"All PDF tools":"Alle PDF-Werkzeuge","Choose a tool to get started, or search by name to find the right PDF task.":"Wähle ein Werkzeug oder suche nach deiner PDF-Aufgabe.","Search PDF tools...":"PDF-Werkzeuge suchen...","Available":"Verfügbar","Coming soon":"Demnächst","Choose a PDF file":"PDF-Datei auswählen","Choose PDF File":"PDF-Datei auswählen","Back to tools":"Zurück zu den Werkzeugen","Privacy First":"Datenschutz zuerst","Lightning Fast":"Blitzschnell","Anywhere Access":"Überall verfügbar","PDF work made effortless.":"PDF-Arbeit leicht gemacht.","Simple PDF tools for everyone.":"Einfache PDF-Werkzeuge für alle.","WHY KIVPDF?":"WARUM KIVPDF?","ADVERTISEMENT":"WERBUNG"},
    "Italiano": {"All PDF tools":"Tutti gli strumenti PDF","Choose a tool to get started, or search by name to find the right PDF task.":"Scegli uno strumento o cerca l'attività PDF che ti serve.","Search PDF tools...":"Cerca strumenti PDF...","Available":"Disponibile","Coming soon":"Prossimamente","Choose a PDF file":"Scegli un file PDF","Choose PDF File":"Scegli file PDF","Back to tools":"Torna agli strumenti","Privacy First":"Privacy al primo posto","Lightning Fast":"Velocissimo","Anywhere Access":"Accesso ovunque","PDF work made effortless.":"Lavorare con i PDF è semplice.","Simple PDF tools for everyone.":"Strumenti PDF semplici per tutti.","WHY KIVPDF?":"PERCHÉ KIVPDF?","ADVERTISEMENT":"PUBBLICITÀ"},
    "Português": {"All PDF tools":"Todas as ferramentas PDF","Choose a tool to get started, or search by name to find the right PDF task.":"Escolha uma ferramenta ou pesquise a tarefa PDF desejada.","Search PDF tools...":"Pesquisar ferramentas PDF...","Available":"Disponível","Coming soon":"Em breve","Choose a PDF file":"Escolher um arquivo PDF","Choose PDF File":"Escolher arquivo PDF","Back to tools":"Voltar às ferramentas","Privacy First":"Privacidade em primeiro lugar","Lightning Fast":"Muito rápido","Anywhere Access":"Acesso em qualquer lugar","PDF work made effortless.":"Trabalhar com PDF ficou fácil.","Simple PDF tools for everyone.":"Ferramentas PDF simples para todos.","WHY KIVPDF?":"POR QUE KIVPDF?","ADVERTISEMENT":"PUBLICIDADE"},
    "العربية": {"All PDF tools":"جميع أدوات PDF","Choose a tool to get started, or search by name to find the right PDF task.":"اختر أداة للبدء أو ابحث عن مهمة PDF التي تريد تنفيذها.","Search PDF tools...":"ابحث عن أدوات PDF...","Available":"متاح","Coming soon":"قريباً","Choose a PDF file":"اختر ملف PDF","Choose PDF File":"اختر ملف PDF","Back to tools":"العودة إلى الأدوات","Privacy First":"الخصوصية أولاً","Lightning Fast":"سرعة فائقة","Anywhere Access":"الوصول من أي مكان","PDF work made effortless.":"إنجاز مهام PDF بكل سهولة.","Simple PDF tools for everyone.":"أدوات PDF بسيطة للجميع.","WHY KIVPDF?":"لماذا KIVPDF؟","ADVERTISEMENT":"إعلان","Merge PDF":"دمج PDF","Split PDF":"تقسيم PDF","Compress PDF":"ضغط PDF","Unlock PDF":"فتح قفل PDF","Protect PDF":"حماية PDF","Rotate PDF":"تدوير PDF","JPG to PDF":"تحويل JPG إلى PDF","PDF to JPG":"تحويل PDF إلى JPG","OCR PDF":"التعرف الضوئي على النصوص","Organize PDF":"تنظيم PDF","Extract Pages":"استخراج الصفحات","Flatten PDF":"تسطيح PDF","Your documents deserve secure handling.":"تستحق مستنداتك معالجة آمنة.","Use KivPDF on desktop, tablet, or mobile.":"استخدم KivPDF على الكمبيوتر أو الجهاز اللوحي أو الهاتف.","Choose a tool":"اختر أداة","All":"الكل","Features":"المميزات","Tools":"الأدوات","Merge PDF files":"دمج ملفات PDF","Select two or more PDF files to combine them.":"حدد ملفي PDF أو أكثر لدمجها في ملف واحد.","Split PDF files":"تقسيم ملفات PDF","Extract pages or divide your PDF into smaller files.":"استخرج صفحات أو قسّم ملف PDF إلى ملفات أصغر.","Compress PDF files":"ضغط ملفات PDF","Reduce PDF file size with safe document optimization. Embedded images are preserved without modification.":"قلّل حجم ملف PDF بتحسين آمن للمستند. تُحفظ الصور المضمنة دون تعديل.","Choose compression level":"اختر مستوى الضغط","Extract Pages":"استخراج الصفحات","Save selected pages from your PDF as a new PDF document.":"احفظ الصفحات المحددة من ملف PDF كمستند جديد.","Pages to extract":"الصفحات المطلوب استخراجها","Enter page numbers or ranges separated by commas.":"أدخل أرقام الصفحات أو نطاقاتها مفصولة بفواصل.","Repair PDF":"إصلاح PDF","Try to rewrite a damaged PDF document and recover readable content.":"حاول إعادة بناء ملف PDF تالف واستعادة المحتوى القابل للقراءة.","OCR PDF":"التعرف الضوئي على النصوص","Recognize text in scanned PDF pages and download it as a text file.":"تعرّف على النص في صفحات PDF الممسوحة ضوئياً ونزّله كملف نصي.","Recognition language":"لغة التعرّف","Force OCR":"فرض التعرّف الضوئي","Flatten PDF":"تسطيح PDF","Convert PDF pages into images inside a new PDF document.":"حوّل صفحات PDF إلى صور داخل مستند PDF جديد.","PDF to JPG":"تحويل PDF إلى JPG","Convert every page of your PDF into a high-quality JPG image.":"حوّل كل صفحة في ملف PDF إلى صورة JPG عالية الجودة.","JPG to PDF":"تحويل JPG إلى PDF","Convert JPG, JPEG and PNG images into one PDF file.":"حوّل صور JPG وJPEG وPNG إلى ملف PDF واحد.","Rotate PDF":"تدوير PDF","Rotate all pages or selected pages in your PDF.":"دوّر جميع صفحات ملف PDF أو صفحات محددة.","Pages to rotate":"الصفحات المطلوب تدويرها","Rotation angle":"زاوية التدوير","90° clockwise":"90 درجة مع عقارب الساعة","270° clockwise":"270 درجة مع عقارب الساعة","Protect PDF":"حماية PDF","Add a password to prevent unauthorized access to your PDF.":"أضف كلمة مرور لمنع الوصول غير المصرح به إلى ملف PDF.","Confirm password":"تأكيد كلمة المرور","Unlock PDF":"إزالة حماية PDF","Remove the password from your PDF using its current password.":"أزل كلمة مرور ملف PDF باستخدام كلمة المرور الحالية.","PDF password":"كلمة مرور PDF","Organize PDF":"تنظيم PDF","Drag pages to reorder them, rotate individual pages, or remove pages you do not need.":"اسحب الصفحات لإعادة ترتيبها أو تدوير صفحات منفردة أو إزالة الصفحات التي لا تحتاج إليها.","Creating page previews...":"جارٍ إنشاء معاينات الصفحات...","Drag and drop pages to change their order.":"اسحب الصفحات وأفلتها لتغيير ترتيبها.","Your split files":"ملفات التقسيم","Something went wrong":"حدث خطأ ما","Before":"قبل","After":"بعد","Saved":"تم الحفظ","Only PDF files are accepted.":"يُسمح بملفات PDF فقط.","This tool is being prepared. It will appear here when processing is ready.":"يجري تجهيز هذه الأداة. ستظهر هنا عند اكتمال إعداد المعالجة.","Choose a tool":"اختر أداة","All Tools":"جميع الأدوات","Explore PDF Tools":"استكشف أدوات PDF","Fast & Easy":"سريع وسهل","Secure Processing":"معالجة آمنة","Works Everywhere":"يعمل في كل مكان","Pages per PDF file":"عدد الصفحات في كل ملف PDF","Each page as a separate PDF":"كل صفحة في ملف PDF منفصل","Extract selected pages into one PDF":"استخراج الصفحات المحددة في ملف PDF واحد","Split into groups of pages":"تقسيم إلى مجموعات من الصفحات","Page numbers or ranges":"أرقام الصفحات أو نطاقاتها","Password":"كلمة المرور","English":"الإنجليزية","Arabic":"العربية","Letter":"Letter","A4":"A4","A5":"A5"},
    "日本語": {"All PDF tools":"すべてのPDFツール","Search PDF tools...":"PDFツールを検索...","Available":"利用可能","Coming soon":"近日公開","Choose a PDF file":"PDFファイルを選択","Back to tools":"ツールに戻る","Privacy First":"プライバシー優先","Lightning Fast":"高速処理","Anywhere Access":"どこからでもアクセス","PDF work made effortless.":"PDF作業をもっと簡単に。","Simple PDF tools for everyone.":"誰でも使えるシンプルなPDFツール。","ADVERTISEMENT":"広告"},
    "Русский": {"All PDF tools":"Все инструменты PDF","Search PDF tools...":"Поиск инструментов PDF...","Available":"Доступно","Coming soon":"Скоро","Choose a PDF file":"Выбрать PDF-файл","Back to tools":"Назад к инструментам","Privacy First":"Конфиденциальность прежде всего","Lightning Fast":"Очень быстро","Anywhere Access":"Доступ отовсюду","PDF work made effortless.":"Работа с PDF без усилий.","Simple PDF tools for everyone.":"Простые PDF-инструменты для всех.","ADVERTISEMENT":"РЕКЛАМА"},
    "한국어": {"All PDF tools":"모든 PDF 도구","Search PDF tools...":"PDF 도구 검색...","Available":"사용 가능","Coming soon":"출시 예정","Choose a PDF file":"PDF 파일 선택","Back to tools":"도구로 돌아가기","Privacy First":"개인정보 보호 우선","Lightning Fast":"초고속","Anywhere Access":"어디서나 이용","PDF work made effortless.":"간편한 PDF 작업.","Simple PDF tools for everyone.":"모두를 위한 간편한 PDF 도구.","ADVERTISEMENT":"광고"},
    "中文 (简体)": {"All PDF tools":"所有 PDF 工具","Search PDF tools...":"搜索 PDF 工具...","Available":"可用","Coming soon":"即将推出","Choose a PDF file":"选择 PDF 文件","Back to tools":"返回工具","Privacy First":"隐私优先","Lightning Fast":"极速处理","Anywhere Access":"随时随地访问","PDF work made effortless.":"轻松处理 PDF。","Simple PDF tools for everyone.":"人人都能使用的简易 PDF 工具。","ADVERTISEMENT":"广告"},
    "中文 (繁體)": {"All PDF tools":"所有 PDF 工具","Search PDF tools...":"搜尋 PDF 工具...","Available":"可用","Coming soon":"即將推出","Choose a PDF file":"選擇 PDF 檔案","Back to tools":"返回工具","Privacy First":"隱私優先","Lightning Fast":"極速處理","Anywhere Access":"隨時隨地存取","PDF work made effortless.":"輕鬆處理 PDF。","Simple PDF tools for everyone.":"人人都能使用的簡易 PDF 工具。","ADVERTISEMENT":"廣告"},
    "Български": {"All PDF tools":"Всички PDF инструменти","Search PDF tools...":"Търсене на PDF инструменти...","Available":"Налично","Coming soon":"Очаквайте скоро","Choose a PDF file":"Изберете PDF файл","Back to tools":"Назад към инструментите","Privacy First":"Поверителността на първо място","Lightning Fast":"Светкавично бързо","Anywhere Access":"Достъп навсякъде","ADVERTISEMENT":"РЕКЛАМА"},
    "Català": {"All PDF tools":"Totes les eines PDF","Search PDF tools...":"Cerca eines PDF...","Available":"Disponible","Coming soon":"Aviat","Choose a PDF file":"Tria un fitxer PDF","Back to tools":"Torna a les eines","Privacy First":"Privadesa primer","Lightning Fast":"Molt ràpid","Anywhere Access":"Accés des de qualsevol lloc","ADVERTISEMENT":"PUBLICITAT"},
    "Nederlands": {"All PDF tools":"Alle PDF-tools","Search PDF tools...":"PDF-tools zoeken...","Available":"Beschikbaar","Coming soon":"Binnenkort","Choose a PDF file":"Kies een PDF-bestand","Back to tools":"Terug naar tools","Privacy First":"Privacy voorop","Lightning Fast":"Razendsnel","Anywhere Access":"Overal toegang","ADVERTISEMENT":"ADVERTENTIE"},
    "Ελληνικά": {"All PDF tools":"Όλα τα εργαλεία PDF","Search PDF tools...":"Αναζήτηση εργαλείων PDF...","Available":"Διαθέσιμο","Coming soon":"Σύντομα","Choose a PDF file":"Επιλογή αρχείου PDF","Back to tools":"Επιστροφή στα εργαλεία","Privacy First":"Πρώτα η ιδιωτικότητα","Lightning Fast":"Αστραπιαία ταχύτητα","Anywhere Access":"Πρόσβαση παντού","ADVERTISEMENT":"ΔΙΑΦΗΜΙΣΗ"},
    "हिन्दी": {"All PDF tools":"सभी PDF टूल","Search PDF tools...":"PDF टूल खोजें...","Available":"उपलब्ध","Coming soon":"जल्द आ रहा है","Choose a PDF file":"PDF फ़ाइल चुनें","Back to tools":"टूल पर वापस जाएँ","Privacy First":"गोपनीयता सबसे पहले","Lightning Fast":"बेहद तेज़","Anywhere Access":"कहीं से भी उपयोग","ADVERTISEMENT":"विज्ञापन"},
    "Bahasa Indonesia": {"All PDF tools":"Semua alat PDF","Search PDF tools...":"Cari alat PDF...","Available":"Tersedia","Coming soon":"Segera hadir","Choose a PDF file":"Pilih file PDF","Back to tools":"Kembali ke alat","Privacy First":"Privasi Diutamakan","Lightning Fast":"Sangat Cepat","Anywhere Access":"Akses dari Mana Saja","ADVERTISEMENT":"IKLAN"},
    "Bahasa Melayu": {"All PDF tools":"Semua alat PDF","Search PDF tools...":"Cari alat PDF...","Available":"Tersedia","Coming soon":"Akan datang","Choose a PDF file":"Pilih fail PDF","Back to tools":"Kembali ke alat","Privacy First":"Privasi Diutamakan","Lightning Fast":"Pantas","Anywhere Access":"Akses Di Mana-mana","ADVERTISEMENT":"IKLAN"},
    "Polski": {"All PDF tools":"Wszystkie narzędzia PDF","Search PDF tools...":"Szukaj narzędzi PDF...","Available":"Dostępne","Coming soon":"Wkrótce","Choose a PDF file":"Wybierz plik PDF","Back to tools":"Wróć do narzędzi","Privacy First":"Prywatność przede wszystkim","Lightning Fast":"Błyskawicznie","Anywhere Access":"Dostęp z każdego miejsca","ADVERTISEMENT":"REKLAMA"},
    "Svenska": {"All PDF tools":"Alla PDF-verktyg","Search PDF tools...":"Sök PDF-verktyg...","Available":"Tillgänglig","Coming soon":"Kommer snart","Choose a PDF file":"Välj en PDF-fil","Back to tools":"Tillbaka till verktygen","Privacy First":"Integritet först","Lightning Fast":"Blixtsnabbt","Anywhere Access":"Åtkomst överallt","ADVERTISEMENT":"ANNONS"},
    "ภาษาไทย": {"All PDF tools":"เครื่องมือ PDF ทั้งหมด","Search PDF tools...":"ค้นหาเครื่องมือ PDF...","Available":"พร้อมใช้งาน","Coming soon":"เร็ว ๆ นี้","Choose a PDF file":"เลือกไฟล์ PDF","Back to tools":"กลับไปที่เครื่องมือ","Privacy First":"ให้ความสำคัญกับความเป็นส่วนตัว","Lightning Fast":"รวดเร็วทันใจ","Anywhere Access":"ใช้งานได้ทุกที่","ADVERTISEMENT":"โฆษณา"},
    "Türkçe": {"All PDF tools":"Tüm PDF araçları","Search PDF tools...":"PDF araçlarını ara...","Available":"Kullanılabilir","Coming soon":"Yakında","Choose a PDF file":"PDF dosyası seç","Back to tools":"Araçlara dön","Privacy First":"Önce gizlilik","Lightning Fast":"Çok hızlı","Anywhere Access":"Her yerden erişim","ADVERTISEMENT":"REKLAM"},
    "Українська": {"All PDF tools":"Усі інструменти PDF","Search PDF tools...":"Пошук інструментів PDF...","Available":"Доступно","Coming soon":"Незабаром","Choose a PDF file":"Вибрати PDF-файл","Back to tools":"Назад до інструментів","Privacy First":"Конфіденційність понад усе","Lightning Fast":"Блискавично швидко","Anywhere Access":"Доступ звідусіль","ADVERTISEMENT":"РЕКЛАМА"},
    "Tiếng Việt": {"All PDF tools":"Tất cả công cụ PDF","Search PDF tools...":"Tìm công cụ PDF...","Available":"Có sẵn","Coming soon":"Sắp ra mắt","Choose a PDF file":"Chọn tệp PDF","Back to tools":"Quay lại công cụ","Privacy First":"Ưu tiên quyền riêng tư","Lightning Fast":"Cực nhanh","Anywhere Access":"Truy cập mọi nơi","ADVERTISEMENT":"QUẢNG CÁO"},
    "Kiswahili": {"All PDF tools":"Zana zote za PDF","Search PDF tools...":"Tafuta zana za PDF...","Available":"Inapatikana","Coming soon":"Inakuja hivi karibuni","Choose a PDF file":"Chagua faili ya PDF","Back to tools":"Rudi kwenye zana","Privacy First":"Faragha Kwanza","Lightning Fast":"Haraka Sana","Anywhere Access":"Ufikiaji Popote","ADVERTISEMENT":"TANGAZO"}

  };


  // Common controls and workflow messages translated for every non-English locale.
  const commonTranslationKeys = ["Choose a PDF file","Choose PDF File","Back to tools","Search PDF tools...","Available","Coming soon","Clear","Processing...","Download","Convert to PDF","Converting Images...","Rotate PDF","Protect PDF","Unlock PDF","Password","Confirm password","PDF password","Something went wrong","Saved","Before","After","Your split files","No tools found. Try another search.","Easy to use","Free tools","No complicated setup","Your files are processed in your browser"];
  const commonTranslationsByLanguage = {
    "Español":["Elegir un archivo PDF","Elegir archivo PDF","Volver a las herramientas","Buscar herramientas PDF...","Disponible","Próximamente","Borrar","Procesando...","Descargar","Convertir a PDF","Convirtiendo imágenes...","Girar PDF","Proteger PDF","Desbloquear PDF","Contraseña","Confirmar contraseña","Contraseña del PDF","Algo salió mal","Guardado","Antes","Después","Tus archivos divididos","No se encontraron herramientas. Prueba otra búsqueda.","Fácil de usar","Herramientas gratuitas","Sin configuración complicada","Tus archivos se procesan en tu navegador"],
    "Français":["Choisir un fichier PDF","Choisir un fichier PDF","Retour aux outils","Rechercher des outils PDF...","Disponible","Bientôt disponible","Effacer","Traitement...","Télécharger","Convertir en PDF","Conversion des images...","Faire pivoter le PDF","Protéger le PDF","Déverrouiller le PDF","Mot de passe","Confirmer le mot de passe","Mot de passe du PDF","Une erreur est survenue","Enregistré","Avant","Après","Vos fichiers divisés","Aucun outil trouvé. Essayez une autre recherche.","Facile à utiliser","Outils gratuits","Aucune configuration compliquée","Vos fichiers sont traités dans votre navigateur"],
    "Deutsch":["PDF-Datei auswählen","PDF-Datei auswählen","Zurück zu den Werkzeugen","PDF-Werkzeuge suchen...","Verfügbar","Demnächst","Leeren","Wird verarbeitet...","Herunterladen","In PDF umwandeln","Bilder werden konvertiert...","PDF drehen","PDF schützen","PDF entsperren","Passwort","Passwort bestätigen","PDF-Passwort","Ein Fehler ist aufgetreten","Gespeichert","Vorher","Nachher","Deine geteilten Dateien","Keine Werkzeuge gefunden. Versuche eine andere Suche.","Einfach zu bedienen","Kostenlose Werkzeuge","Keine komplizierte Einrichtung","Deine Dateien werden in deinem Browser verarbeitet"],
    "Italiano":["Scegli un file PDF","Scegli file PDF","Torna agli strumenti","Cerca strumenti PDF...","Disponibile","Prossimamente","Cancella","Elaborazione...","Scarica","Converti in PDF","Conversione delle immagini...","Ruota PDF","Proteggi PDF","Sblocca PDF","Password","Conferma password","Password PDF","Qualcosa è andato storto","Salvato","Prima","Dopo","I tuoi file divisi","Nessuno strumento trovato. Prova un'altra ricerca.","Facile da usare","Strumenti gratuiti","Nessuna configurazione complicata","I tuoi file vengono elaborati nel browser"],
    "Português":["Escolher um arquivo PDF","Escolher arquivo PDF","Voltar às ferramentas","Pesquisar ferramentas PDF...","Disponível","Em breve","Limpar","Processando...","Baixar","Converter para PDF","Convertendo imagens...","Girar PDF","Proteger PDF","Desbloquear PDF","Senha","Confirmar senha","Senha do PDF","Algo deu errado","Salvo","Antes","Depois","Seus arquivos divididos","Nenhuma ferramenta encontrada. Tente outra pesquisa.","Fácil de usar","Ferramentas gratuitas","Sem configuração complicada","Seus arquivos são processados no navegador"],
    "العربية":["اختر ملف PDF","اختر ملف PDF","العودة إلى الأدوات","ابحث عن أدوات PDF...","متاح","قريباً","مسح","جارٍ المعالجة...","تنزيل","تحويل إلى PDF","جارٍ تحويل الصور...","تدوير PDF","حماية PDF","فتح قفل PDF","كلمة المرور","تأكيد كلمة المرور","كلمة مرور PDF","حدث خطأ ما","تم الحفظ","قبل","بعد","ملفاتك المقسمة","لم يتم العثور على أدوات. جرّب بحثاً آخر.","سهل الاستخدام","أدوات مجانية","دون إعدادات معقدة","تتم معالجة ملفاتك في متصفحك"],
    "日本語":["PDFファイルを選択","PDFファイルを選択","ツールに戻る","PDFツールを検索...","利用可能","近日公開","クリア","処理中...","ダウンロード","PDFに変換","画像を変換中...","PDFを回転","PDFを保護","PDFのロックを解除","パスワード","パスワードを確認","PDFパスワード","問題が発生しました","保存済み","前","後","分割したファイル","ツールが見つかりません。別の語句で検索してください。","使いやすい","無料ツール","複雑な設定は不要","ファイルはブラウザー内で処理されます"],
    "Русский":["Выбрать PDF-файл","Выбрать PDF-файл","Назад к инструментам","Поиск инструментов PDF...","Доступно","Скоро","Очистить","Обработка...","Скачать","Преобразовать в PDF","Преобразование изображений...","Повернуть PDF","Защитить PDF","Разблокировать PDF","Пароль","Подтвердите пароль","Пароль PDF","Произошла ошибка","Сохранено","До","После","Ваши разделённые файлы","Инструменты не найдены. Попробуйте другой запрос.","Просто использовать","Бесплатные инструменты","Без сложной настройки","Файлы обрабатываются в вашем браузере"],
    "한국어":["PDF 파일 선택","PDF 파일 선택","도구로 돌아가기","PDF 도구 검색...","사용 가능","출시 예정","지우기","처리 중...","다운로드","PDF로 변환","이미지 변환 중...","PDF 회전","PDF 보호","PDF 잠금 해제","비밀번호","비밀번호 확인","PDF 비밀번호","문제가 발생했습니다","저장됨","이전","이후","분할된 파일","도구를 찾을 수 없습니다. 다른 검색어를 입력하세요.","사용하기 쉬움","무료 도구","복잡한 설정 불필요","파일은 브라우저에서 처리됩니다"],
    "中文 (简体)":["选择 PDF 文件","选择 PDF 文件","返回工具","搜索 PDF 工具...","可用","即将推出","清除","正在处理...","下载","转换为 PDF","正在转换图像...","旋转 PDF","保护 PDF","解锁 PDF","密码","确认密码","PDF 密码","出了点问题","已保存","之前","之后","拆分后的文件","未找到工具。请尝试其他搜索。","易于使用","免费工具","无需复杂设置","文件将在浏览器中处理"],
    "中文 (繁體)":["選擇 PDF 檔案","選擇 PDF 檔案","返回工具","搜尋 PDF 工具...","可用","即將推出","清除","處理中...","下載","轉換為 PDF","正在轉換圖片...","旋轉 PDF","保護 PDF","解除 PDF 鎖定","密碼","確認密碼","PDF 密碼","發生錯誤","已儲存","之前","之後","分割後的檔案","找不到工具。請嘗試其他搜尋。","簡單易用","免費工具","無需複雜設定","檔案會在瀏覽器中處理"],
    "Български":["Изберете PDF файл","Изберете PDF файл","Назад към инструментите","Търсене на PDF инструменти...","Налично","Очаквайте скоро","Изчистване","Обработване...","Изтегляне","Конвертиране в PDF","Преобразуване на изображения...","Завъртане на PDF","Защита на PDF","Отключване на PDF","Парола","Потвърдете паролата","Парола за PDF","Възникна грешка","Запазено","Преди","След","Вашите разделени файлове","Няма намерени инструменти. Опитайте друго търсене.","Лесни за използване","Безплатни инструменти","Без сложна настройка","Файловете се обработват във вашия браузър"],
    "Català":["Tria un fitxer PDF","Tria un fitxer PDF","Torna a les eines","Cerca eines PDF...","Disponible","Aviat","Esborra","Processant...","Baixa","Converteix a PDF","Convertint imatges...","Gira PDF","Protegeix PDF","Desbloqueja PDF","Contrasenya","Confirma la contrasenya","Contrasenya del PDF","S'ha produït un error","Desat","Abans","Després","Els teus fitxers dividits","No s'ha trobat cap eina. Prova una altra cerca.","Fàcil d'utilitzar","Eines gratuïtes","Sense configuracions complicades","Els fitxers es processen al navegador"],
    "Nederlands":["Kies een PDF-bestand","Kies PDF-bestand","Terug naar tools","PDF-tools zoeken...","Beschikbaar","Binnenkort","Wissen","Verwerken...","Downloaden","Converteren naar PDF","Afbeeldingen converteren...","PDF draaien","PDF beveiligen","PDF ontgrendelen","Wachtwoord","Wachtwoord bevestigen","PDF-wachtwoord","Er is iets misgegaan","Opgeslagen","Voor","Na","Je gesplitste bestanden","Geen tools gevonden. Probeer een andere zoekopdracht.","Eenvoudig in gebruik","Gratis tools","Geen ingewikkelde installatie","Je bestanden worden in je browser verwerkt"],
    "Ελληνικά":["Επιλογή αρχείου PDF","Επιλογή αρχείου PDF","Επιστροφή στα εργαλεία","Αναζήτηση εργαλείων PDF...","Διαθέσιμο","Σύντομα","Εκκαθάριση","Επεξεργασία...","Λήψη","Μετατροπή σε PDF","Μετατροπή εικόνων...","Περιστροφή PDF","Προστασία PDF","Ξεκλείδωμα PDF","Κωδικός","Επιβεβαίωση κωδικού","Κωδικός PDF","Παρουσιάστηκε σφάλμα","Αποθηκεύτηκε","Πριν","Μετά","Τα διαχωρισμένα αρχεία σας","Δεν βρέθηκαν εργαλεία. Δοκιμάστε άλλη αναζήτηση.","Εύκολη χρήση","Δωρεάν εργαλεία","Χωρίς περίπλοκη ρύθμιση","Τα αρχεία σας υποβάλλονται σε επεξεργασία στο πρόγραμμα περιήγησης"],
    "हिन्दी":["PDF फ़ाइल चुनें","PDF फ़ाइल चुनें","टूल पर वापस जाएँ","PDF टूल खोजें...","उपलब्ध","जल्द आ रहा है","साफ़ करें","प्रक्रिया जारी है...","डाउनलोड करें","PDF में बदलें","छवियाँ बदली जा रही हैं...","PDF घुमाएँ","PDF सुरक्षित करें","PDF अनलॉक करें","पासवर्ड","पासवर्ड की पुष्टि करें","PDF पासवर्ड","कुछ गलत हुआ","सहेजा गया","पहले","बाद में","आपकी विभाजित फ़ाइलें","कोई टूल नहीं मिला। कोई अन्य खोज आज़माएँ।","उपयोग में आसान","मुफ़्त टूल","जटिल सेटअप नहीं","आपकी फ़ाइलें ब्राउज़र में संसाधित होती हैं"],
    "Bahasa Indonesia":["Pilih file PDF","Pilih File PDF","Kembali ke alat","Cari alat PDF...","Tersedia","Segera hadir","Hapus","Memproses...","Unduh","Konversi ke PDF","Mengonversi gambar...","Putar PDF","Lindungi PDF","Buka kunci PDF","Kata sandi","Konfirmasi kata sandi","Kata sandi PDF","Terjadi kesalahan","Tersimpan","Sebelum","Sesudah","File hasil pemisahan Anda","Alat tidak ditemukan. Coba pencarian lain.","Mudah digunakan","Alat gratis","Tanpa pengaturan rumit","File Anda diproses di browser"],
    "Bahasa Melayu":["Pilih fail PDF","Pilih Fail PDF","Kembali ke alat","Cari alat PDF...","Tersedia","Akan datang","Kosongkan","Sedang diproses...","Muat turun","Tukar kepada PDF","Menukar imej...","Putar PDF","Lindungi PDF","Buka kunci PDF","Kata laluan","Sahkan kata laluan","Kata laluan PDF","Ralat telah berlaku","Disimpan","Sebelum","Selepas","Fail yang dipisahkan","Alat tidak ditemui. Cuba carian lain.","Mudah digunakan","Alat percuma","Tanpa tetapan yang rumit","Fail anda diproses dalam pelayar"],
    "Polski":["Wybierz plik PDF","Wybierz plik PDF","Wróć do narzędzi","Szukaj narzędzi PDF...","Dostępne","Wkrótce","Wyczyść","Przetwarzanie...","Pobierz","Konwertuj do PDF","Konwertowanie obrazów...","Obróć PDF","Chroń PDF","Odblokuj PDF","Hasło","Potwierdź hasło","Hasło PDF","Wystąpił błąd","Zapisano","Przed","Po","Podzielone pliki","Nie znaleziono narzędzi. Spróbuj innego wyszukiwania.","Łatwe w użyciu","Darmowe narzędzia","Bez skomplikowanej konfiguracji","Twoje pliki są przetwarzane w przeglądarce"],
    "Svenska":["Välj en PDF-fil","Välj PDF-fil","Tillbaka till verktygen","Sök PDF-verktyg...","Tillgänglig","Kommer snart","Rensa","Bearbetar...","Ladda ned","Konvertera till PDF","Konverterar bilder...","Rotera PDF","Skydda PDF","Lås upp PDF","Lösenord","Bekräfta lösenord","PDF-lösenord","Något gick fel","Sparat","Före","Efter","Dina delade filer","Inga verktyg hittades. Prova en annan sökning.","Enkelt att använda","Kostnadsfria verktyg","Ingen komplicerad installation","Dina filer bearbetas i webbläsaren"],
    "ภาษาไทย":["เลือกไฟล์ PDF","เลือกไฟล์ PDF","กลับไปที่เครื่องมือ","ค้นหาเครื่องมือ PDF...","พร้อมใช้งาน","เร็ว ๆ นี้","ล้าง","กำลังประมวลผล...","ดาวน์โหลด","แปลงเป็น PDF","กำลังแปลงรูปภาพ...","หมุน PDF","ป้องกัน PDF","ปลดล็อก PDF","รหัสผ่าน","ยืนยันรหัสผ่าน","รหัสผ่าน PDF","เกิดข้อผิดพลาด","บันทึกแล้ว","ก่อน","หลัง","ไฟล์ที่แยกแล้วของคุณ","ไม่พบเครื่องมือ ลองค้นหาใหม่","ใช้งานง่าย","เครื่องมือฟรี","ไม่ต้องตั้งค่าซับซ้อน","ไฟล์ของคุณจะถูกประมวลผลในเบราว์เซอร์"],
    "Türkçe":["PDF dosyası seç","PDF Dosyası Seç","Araçlara dön","PDF araçlarını ara...","Kullanılabilir","Yakında","Temizle","İşleniyor...","İndir","PDF'ye dönüştür","Görseller dönüştürülüyor...","PDF'yi döndür","PDF'yi koru","PDF kilidini aç","Parola","Parolayı onayla","PDF parolası","Bir şeyler ters gitti","Kaydedildi","Önce","Sonra","Bölünmüş dosyalarınız","Araç bulunamadı. Başka bir arama deneyin.","Kullanımı kolay","Ücretsiz araçlar","Karmaşık kurulum yok","Dosyalarınız tarayıcınızda işlenir"],
    "Українська":["Вибрати PDF-файл","Вибрати PDF-файл","Назад до інструментів","Пошук інструментів PDF...","Доступно","Незабаром","Очистити","Обробка...","Завантажити","Перетворити на PDF","Перетворення зображень...","Повернути PDF","Захистити PDF","Розблокувати PDF","Пароль","Підтвердьте пароль","Пароль PDF","Сталася помилка","Збережено","До","Після","Ваші розділені файли","Інструментів не знайдено. Спробуйте інший пошук.","Просто у використанні","Безкоштовні інструменти","Без складного налаштування","Ваші файли обробляються у браузері"],
    "Tiếng Việt":["Chọn tệp PDF","Chọn tệp PDF","Quay lại công cụ","Tìm công cụ PDF...","Có sẵn","Sắp ra mắt","Xóa","Đang xử lý...","Tải xuống","Chuyển đổi sang PDF","Đang chuyển đổi hình ảnh...","Xoay PDF","Bảo vệ PDF","Mở khóa PDF","Mật khẩu","Xác nhận mật khẩu","Mật khẩu PDF","Đã xảy ra lỗi","Đã lưu","Trước","Sau","Các tệp đã tách của bạn","Không tìm thấy công cụ. Hãy thử tìm kiếm khác.","Dễ sử dụng","Công cụ miễn phí","Không cần thiết lập phức tạp","Tệp của bạn được xử lý ngay trong trình duyệt"],
    "Kiswahili":["Chagua faili ya PDF","Chagua Faili ya PDF","Rudi kwenye zana","Tafuta zana za PDF...","Inapatikana","Inakuja hivi karibuni","Futa","Inachakata...","Pakua","Badilisha kuwa PDF","Inabadilisha picha...","Zungusha PDF","Linda PDF","Fungua PDF","Nenosiri","Thibitisha nenosiri","Nenosiri la PDF","Hitilafu imetokea","Imehifadhiwa","Kabla","Baada","Faili zako zilizogawanywa","Hakuna zana zilizopatikana. Jaribu utafutaji mwingine.","Rahisi kutumia","Zana za bure","Hakuna usanidi mgumu","Faili zako huchakatwa kwenye kivinjari"]
  };
  const extraCommonTranslationKeys = ["Secure Processing","Fast & Easy","Works Everywhere"];
  const extraCommonTranslationsByLanguage = {
    "Español":["Procesamiento seguro","Rápido y fácil","Funciona en todas partes"],
    "Français":["Traitement sécurisé","Rapide et facile","Fonctionne partout"],
    "Deutsch":["Sichere Verarbeitung","Schnell und einfach","Funktioniert überall"],
    "Italiano":["Elaborazione sicura","Veloce e facile","Funziona ovunque"],
    "Português":["Processamento seguro","Rápido e fácil","Funciona em qualquer lugar"],
    "العربية":["معالجة آمنة","سريع وسهل","يعمل في كل مكان"],
    "日本語":["安全な処理","高速で簡単","どこでも使えます"],
    "Русский":["Безопасная обработка","Быстро и просто","Работает везде"],
    "한국어":["안전한 처리","빠르고 간편함","어디서나 사용 가능"],
    "中文 (简体)":["安全处理","快速简便","随处可用"],
    "中文 (繁體)":["安全處理","快速簡便","隨處可用"],
    "Български":["Сигурна обработка","Бързо и лесно","Работи навсякъде"],
    "Català":["Processament segur","Ràpid i fàcil","Funciona a tot arreu"],
    "Nederlands":["Veilige verwerking","Snel en eenvoudig","Werkt overal"],
    "Ελληνικά":["Ασφαλής επεξεργασία","Γρήγορα και εύκολα","Λειτουργεί παντού"],
    "हिन्दी":["सुरक्षित प्रोसेसिंग","तेज़ और आसान","हर जगह काम करता है"],
    "Bahasa Indonesia":["Pemrosesan Aman","Cepat & Mudah","Berfungsi di Mana Saja"],
    "Bahasa Melayu":["Pemprosesan Selamat","Pantas & Mudah","Berfungsi di Mana-mana"],
    "Polski":["Bezpieczne przetwarzanie","Szybko i łatwo","Działa wszędzie"],
    "Svenska":["Säker bearbetning","Snabbt och enkelt","Fungerar överallt"],
    "ภาษาไทย":["ประมวลผลอย่างปลอดภัย","รวดเร็วและง่ายดาย","ใช้งานได้ทุกที่"],
    "Türkçe":["Güvenli İşleme","Hızlı ve Kolay","Her Yerde Çalışır"],
    "Українська":["Безпечна обробка","Швидко та просто","Працює всюди"],
    "Tiếng Việt":["Xử lý an toàn","Nhanh chóng và dễ dàng","Hoạt động ở mọi nơi"],
    "Kiswahili":["Uchakataji Salama","Haraka na Rahisi","Hufanya Kazi Kila Mahali"]
  };
  Object.entries(extraCommonTranslationsByLanguage).forEach(([language, entries]) => {
    const dictionary = translations[language] || (translations[language] = {});
    extraCommonTranslationKeys.forEach((key, index) => { dictionary[key] = entries[index]; });
  });
  const homepageTranslationKeys = ["SIMPLE. FAST. SECURE.","All your PDF tools.","One simple place.","Explore PDF Tools","Simple. Secure. Free.","All tools","PDF TOOLS","Choose a tool"];
  const homepageTranslationsByLanguage = {
    "Español":["SIMPLE. RÁPIDO. SEGURO.","Todas tus herramientas PDF.","Un solo lugar.","Explorar herramientas PDF","Simple. Seguro. Gratis.","Todas las herramientas","HERRAMIENTAS PDF","Elige una herramienta"],
    "Français":["SIMPLE. RAPIDE. SÉCURISÉ.","Tous vos outils PDF.","Un seul endroit.","Explorer les outils PDF","Simple. Sécurisé. Gratuit.","Tous les outils","OUTILS PDF","Choisir un outil"],
    "Deutsch":["EINFACH. SCHNELL. SICHER.","Alle PDF-Werkzeuge.","Ein einfacher Ort.","PDF-Werkzeuge entdecken","Einfach. Sicher. Kostenlos.","Alle Werkzeuge","PDF-WERKZEUGE","Werkzeug auswählen"],
    "Italiano":["SEMPLICE. VELOCE. SICURO.","Tutti i tuoi strumenti PDF.","Un unico posto.","Esplora gli strumenti PDF","Semplice. Sicuro. Gratis.","Tutti gli strumenti","STRUMENTI PDF","Scegli uno strumento"],
    "Português":["SIMPLES. RÁPIDO. SEGURO.","Todas as suas ferramentas PDF.","Um só lugar.","Explorar ferramentas PDF","Simples. Seguro. Grátis.","Todas as ferramentas","FERRAMENTAS PDF","Escolha uma ferramenta"],
    "العربية":["بسيط. سريع. آمن.","كل أدوات PDF التي تحتاجها.","مكان واحد بسيط.","استكشف أدوات PDF","بسيط. آمن. مجاني.","كل الأدوات","أدوات PDF","اختر أداة"],
    "日本語":["シンプル。高速。安全。","PDFツールがすべてここに。","ひとつの場所で。","PDFツールを見る","シンプル。安全。無料。","すべてのツール","PDFツール","ツールを選択"],
    "Русский":["ПРОСТО. БЫСТРО. БЕЗОПАСНО.","Все ваши инструменты PDF.","В одном месте.","Все инструменты PDF","Просто. Безопасно. Бесплатно.","Все инструменты","ИНСТРУМЕНТЫ PDF","Выберите инструмент"],
    "한국어":["간편하게. 빠르게. 안전하게.","모든 PDF 도구를 한곳에서.","하나의 간단한 공간.","PDF 도구 둘러보기","간편하게. 안전하게. 무료로.","모든 도구","PDF 도구","도구 선택"],
    "中文 (简体)":["简单。快速。安全。","您需要的所有 PDF 工具。","一个简单的地方。","探索 PDF 工具","简单。安全。免费。","所有工具","PDF 工具","选择工具"],
    "中文 (繁體)":["簡單。快速。安全。","您需要的所有 PDF 工具。","一個簡單的地方。","探索 PDF 工具","簡單。安全。免費。","所有工具","PDF 工具","選擇工具"],
    "Български":["ЛЕСНО. БЪРЗО. СИГУРНО.","Всички ваши PDF инструменти.","Всичко на едно място.","Разгледайте PDF инструментите","Лесно. Сигурно. Безплатно.","Всички инструменти","PDF ИНСТРУМЕНТИ","Изберете инструмент"],
    "Català":["SENZILL. RÀPID. SEGUR.","Totes les eines PDF que necessites.","Un sol lloc.","Explora les eines PDF","Fàcil. Segur. Gratuït.","Totes les eines","EINES PDF","Tria una eina"],
    "Nederlands":["EENVOUDIG. SNEL. VEILIG.","Al je PDF-tools.","Eén eenvoudige plek.","Ontdek PDF-tools","Eenvoudig. Veilig. Gratis.","Alle tools","PDF-TOOLS","Kies een tool"],
    "Ελληνικά":["ΑΠΛΑ. ΓΡΗΓΟΡΑ. ΑΣΦΑΛΗ.","Όλα τα εργαλεία PDF σας.","Ένα απλό μέρος.","Εξερευνήστε τα εργαλεία PDF","Απλά. Ασφαλή. Δωρεάν.","Όλα τα εργαλεία","ΕΡΓΑΛΕΙΑ PDF","Επιλέξτε εργαλείο"],
    "हिन्दी":["आसान। तेज़। सुरक्षित।","आपके सभी PDF टूल।","एक आसान जगह।","PDF टूल देखें","आसान। सुरक्षित। मुफ़्त।","सभी टूल","PDF टूल","टूल चुनें"],
    "Bahasa Indonesia":["SEDERHANA. CEPAT. AMAN.","Semua alat PDF Anda.","Satu tempat sederhana.","Jelajahi Alat PDF","Sederhana. Aman. Gratis.","Semua Alat","ALAT PDF","Pilih alat"],
    "Bahasa Melayu":["MUDAH. PANTAS. SELAMAT.","Semua alat PDF anda.","Satu tempat yang mudah.","Terokai Alat PDF","Mudah. Selamat. Percuma.","Semua alat","ALAT PDF","Pilih alat"],
    "Polski":["PROSTO. SZYBKO. BEZPIECZNIE.","Wszystkie narzędzia PDF.","Jedno proste miejsce.","Poznaj narzędzia PDF","Prosto. Bezpiecznie. Bezpłatnie.","Wszystkie narzędzia","NARZĘDZIA PDF","Wybierz narzędzie"],
    "Svenska":["ENKELT. SNABBT. SÄKERT.","Alla dina PDF-verktyg.","En enkel plats.","Utforska PDF-verktyg","Enkelt. Säkert. Gratis.","Alla verktyg","PDF-VERKTYG","Välj ett verktyg"],
    "ภาษาไทย":["ง่าย รวดเร็ว ปลอดภัย","เครื่องมือ PDF ทั้งหมดของคุณ","ครบจบในที่เดียว","สำรวจเครื่องมือ PDF","ง่าย ปลอดภัย ฟรี","เครื่องมือทั้งหมด","เครื่องมือ PDF","เลือกเครื่องมือ"],
    "Türkçe":["BASİT. HIZLI. GÜVENLİ.","Tüm PDF araçlarınız.","Tek bir kolay yer.","PDF Araçlarını Keşfet","Basit. Güvenli. Ücretsiz.","Tüm araçlar","PDF ARAÇLARI","Bir araç seçin"],
    "Українська":["ПРОСТО. ШВИДКО. БЕЗПЕЧНО.","Усі ваші PDF-інструменти.","В одному місці.","Переглянути PDF-інструменти","Просто. Безпечно. Безкоштовно.","Усі інструменти","PDF-ІНСТРУМЕНТИ","Виберіть інструмент"],
    "Tiếng Việt":["ĐƠN GIẢN. NHANH. AN TOÀN.","Tất cả công cụ PDF của bạn.","Trong một nơi duy nhất.","Khám phá công cụ PDF","Đơn giản. An toàn. Miễn phí.","Tất cả công cụ","CÔNG CỤ PDF","Chọn một công cụ"],
    "Kiswahili":["RAHISI. HARAKA. SALAMA.","Zana zako zote za PDF.","Mahali pamoja rahisi.","Gundua Zana za PDF","Rahisi. Salama. Bila malipo.","Zana Zote","ZANA ZA PDF","Chagua zana"]
  };
  Object.entries(homepageTranslationsByLanguage).forEach(([language, entries]) => {
    const dictionary = translations[language] || (translations[language] = {});
    homepageTranslationKeys.forEach((key, index) => { dictionary[key] = entries[index]; });
  });
  Object.entries(commonTranslationsByLanguage).forEach(([language, entries]) => {
    const dictionary = translations[language] || (translations[language] = {});
    commonTranslationKeys.forEach((key, index) => { dictionary[key] = entries[index]; });
  });

  // Shared PDF-tool vocabulary across all supported interface languages.
  const toolTranslationKeys = ["Merge PDF files","Split PDF files","Compress PDF files","Organize PDF","Extract Pages","Repair PDF","OCR PDF","Flatten PDF","PDF to JPG","JPG to PDF","Rotate PDF","Protect PDF","Unlock PDF","Choose compression level","Pages to extract","Pages to rotate","Rotation angle","Confirm password","PDF password","Only PDF files are accepted."];
  const toolTranslationsByLanguage = {"Español":["Combinar archivos PDF","Dividir archivos PDF","Comprimir archivos PDF","Organizar PDF","Extraer páginas","Reparar PDF","OCR de PDF","Aplanar PDF","PDF a JPG","JPG a PDF","Girar PDF","Proteger PDF","Desbloquear PDF","Elegir nivel de compresión","Páginas que extraer","Páginas que girar","Ángulo de rotación","Confirmar contraseña","Contraseña del PDF","Solo se aceptan archivos PDF."],"Français":["Fusionner des fichiers PDF","Diviser des fichiers PDF","Compresser des fichiers PDF","Organiser le PDF","Extraire des pages","Réparer le PDF","OCR PDF","Aplatir le PDF","PDF en JPG","JPG en PDF","Faire pivoter le PDF","Protéger le PDF","Déverrouiller le PDF","Choisir le niveau de compression","Pages à extraire","Pages à faire pivoter","Angle de rotation","Confirmer le mot de passe","Mot de passe du PDF","Seuls les fichiers PDF sont acceptés."],"Deutsch":["PDF-Dateien zusammenführen","PDF-Dateien teilen","PDF-Dateien komprimieren","PDF organisieren","Seiten extrahieren","PDF reparieren","PDF-OCR","PDF reduzieren","PDF in JPG","JPG in PDF","PDF drehen","PDF schützen","PDF entsperren","Komprimierungsstufe wählen","Zu extrahierende Seiten","Zu drehende Seiten","Drehwinkel","Passwort bestätigen","PDF-Passwort","Nur PDF-Dateien werden akzeptiert."],"Italiano":["Unisci file PDF","Dividi file PDF","Comprimi file PDF","Organizza PDF","Estrai pagine","Ripara PDF","OCR PDF","Appiattisci PDF","Da PDF a JPG","Da JPG a PDF","Ruota PDF","Proteggi PDF","Sblocca PDF","Scegli il livello di compressione","Pagine da estrarre","Pagine da ruotare","Angolo di rotazione","Conferma password","Password PDF","Sono accettati solo file PDF."],"Português":["Juntar arquivos PDF","Dividir arquivos PDF","Comprimir arquivos PDF","Organizar PDF","Extrair páginas","Reparar PDF","OCR de PDF","Achatar PDF","PDF para JPG","JPG para PDF","Girar PDF","Proteger PDF","Desbloquear PDF","Escolher nível de compressão","Páginas para extrair","Páginas para girar","Ângulo de rotação","Confirmar senha","Senha do PDF","Apenas arquivos PDF são aceitos."],"العربية":["دمج ملفات PDF","تقسيم ملفات PDF","ضغط ملفات PDF","تنظيم PDF","استخراج الصفحات","إصلاح PDF","التعرّف الضوئي على PDF","تسطيح PDF","تحويل PDF إلى JPG","تحويل JPG إلى PDF","تدوير PDF","حماية PDF","إلغاء قفل PDF","اختر مستوى الضغط","الصفحات المطلوب استخراجها","الصفحات المطلوب تدويرها","زاوية التدوير","تأكيد كلمة المرور","كلمة مرور PDF","يُسمح بملفات PDF فقط."],"日本語":["PDFファイルを結合","PDFファイルを分割","PDFファイルを圧縮","PDFを整理","ページを抽出","PDFを修復","PDFのOCR","PDFをフラット化","PDFからJPGへ","JPGからPDFへ","PDFを回転","PDFを保護","PDFのロックを解除","圧縮レベルを選択","抽出するページ","回転するページ","回転角度","パスワードを確認","PDFパスワード","PDFファイルのみ使用できます。"],"Русский":["Объединить PDF-файлы","Разделить PDF-файлы","Сжать PDF-файлы","Упорядочить PDF","Извлечь страницы","Восстановить PDF","Распознавание текста в PDF","Свести PDF","PDF в JPG","JPG в PDF","Повернуть PDF","Защитить PDF","Разблокировать PDF","Выберите уровень сжатия","Страницы для извлечения","Страницы для поворота","Угол поворота","Подтвердите пароль","Пароль PDF","Принимаются только PDF-файлы."],"한국어":["PDF 파일 병합","PDF 파일 분할","PDF 파일 압축","PDF 정리","페이지 추출","PDF 복구","PDF OCR","PDF 평면화","PDF를 JPG로","JPG를 PDF로","PDF 회전","PDF 보호","PDF 잠금 해제","압축 수준 선택","추출할 페이지","회전할 페이지","회전 각도","비밀번호 확인","PDF 비밀번호","PDF 파일만 허용됩니다."],"中文 (简体)":["合并 PDF 文件","拆分 PDF 文件","压缩 PDF 文件","整理 PDF","提取页面","修复 PDF","PDF 文字识别","扁平化 PDF","PDF 转 JPG","JPG 转 PDF","旋转 PDF","保护 PDF","解锁 PDF","选择压缩级别","要提取的页面","要旋转的页面","旋转角度","确认密码","PDF 密码","仅支持 PDF 文件。"],"中文 (繁體)":["合併 PDF 檔案","分割 PDF 檔案","壓縮 PDF 檔案","整理 PDF","擷取頁面","修復 PDF","PDF 文字辨識","扁平化 PDF","PDF 轉 JPG","JPG 轉 PDF","旋轉 PDF","保護 PDF","解除 PDF 鎖定","選擇壓縮等級","要擷取的頁面","要旋轉的頁面","旋轉角度","確認密碼","PDF 密碼","僅支援 PDF 檔案。"],"Български":["Обединяване на PDF файлове","Разделяне на PDF файлове","Компресиране на PDF файлове","Организиране на PDF","Извличане на страници","Поправка на PDF","OCR на PDF","Сплескване на PDF","PDF към JPG","JPG към PDF","Завъртане на PDF","Защита на PDF","Отключване на PDF","Изберете ниво на компресия","Страници за извличане","Страници за завъртане","Ъгъл на завъртане","Потвърдете паролата","Парола за PDF","Приемат се само PDF файлове."],"Català":["Combina fitxers PDF","Divideix fitxers PDF","Comprimeix fitxers PDF","Organitza PDF","Extreu pàgines","Repara PDF","OCR de PDF","Aplana PDF","PDF a JPG","JPG a PDF","Gira PDF","Protegeix PDF","Desbloqueja PDF","Tria el nivell de compressió","Pàgines per extreure","Pàgines per girar","Angle de rotació","Confirma la contrasenya","Contrasenya del PDF","Només s'accepten fitxers PDF."],"Nederlands":["PDF-bestanden samenvoegen","PDF-bestanden splitsen","PDF-bestanden comprimeren","PDF ordenen","Pagina's extraheren","PDF repareren","PDF-OCR","PDF afvlakken","PDF naar JPG","JPG naar PDF","PDF draaien","PDF beveiligen","PDF ontgrendelen","Compressieniveau kiezen","Te extraheren pagina's","Te draaien pagina's","Rotatiehoek","Wachtwoord bevestigen","PDF-wachtwoord","Alleen PDF-bestanden zijn toegestaan."],"Ελληνικά":["Συγχώνευση αρχείων PDF","Διαχωρισμός αρχείων PDF","Συμπίεση αρχείων PDF","Οργάνωση PDF","Εξαγωγή σελίδων","Επιδιόρθωση PDF","OCR PDF","Ισοπέδωση PDF","PDF σε JPG","JPG σε PDF","Περιστροφή PDF","Προστασία PDF","Ξεκλείδωμα PDF","Επιλογή επιπέδου συμπίεσης","Σελίδες για εξαγωγή","Σελίδες για περιστροφή","Γωνία περιστροφής","Επιβεβαίωση κωδικού","Κωδικός PDF","Γίνονται δεκτά μόνο αρχεία PDF."],"हिन्दी":["PDF फ़ाइलें जोड़ें","PDF फ़ाइलें विभाजित करें","PDF फ़ाइलें संपीड़ित करें","PDF व्यवस्थित करें","पेज निकालें","PDF सुधारें","PDF OCR","PDF फ़्लैटन करें","PDF से JPG","JPG से PDF","PDF घुमाएँ","PDF सुरक्षित करें","PDF अनलॉक करें","संपीड़न स्तर चुनें","निकालने वाले पेज","घुमाने वाले पेज","घुमाव कोण","पासवर्ड की पुष्टि करें","PDF पासवर्ड","केवल PDF फ़ाइलें स्वीकार की जाती हैं।"],"Bahasa Indonesia":["Gabungkan file PDF","Pisahkan file PDF","Kompres file PDF","Atur PDF","Ekstrak halaman","Perbaiki PDF","OCR PDF","Ratakan PDF","PDF ke JPG","JPG ke PDF","Putar PDF","Lindungi PDF","Buka kunci PDF","Pilih tingkat kompresi","Halaman untuk diekstrak","Halaman untuk diputar","Sudut rotasi","Konfirmasi kata sandi","Kata sandi PDF","Hanya file PDF yang diterima."],"Bahasa Melayu":["Gabungkan fail PDF","Pisahkan fail PDF","Mampatkan fail PDF","Susun PDF","Ekstrak halaman","Baiki PDF","OCR PDF","Ratakan PDF","PDF ke JPG","JPG ke PDF","Putar PDF","Lindungi PDF","Buka kunci PDF","Pilih tahap mampatan","Halaman untuk diekstrak","Halaman untuk diputar","Sudut putaran","Sahkan kata laluan","Kata laluan PDF","Hanya fail PDF diterima."],"Polski":["Scal pliki PDF","Podziel pliki PDF","Kompresuj pliki PDF","Organizuj PDF","Wyodrębnij strony","Napraw PDF","OCR PDF","Spłaszcz PDF","PDF do JPG","JPG do PDF","Obróć PDF","Chroń PDF","Odblokuj PDF","Wybierz poziom kompresji","Strony do wyodrębnienia","Strony do obrócenia","Kąt obrotu","Potwierdź hasło","Hasło PDF","Akceptowane są tylko pliki PDF."],"Svenska":["Slå ihop PDF-filer","Dela PDF-filer","Komprimera PDF-filer","Organisera PDF","Extrahera sidor","Reparera PDF","OCR för PDF","Platta till PDF","PDF till JPG","JPG till PDF","Rotera PDF","Skydda PDF","Lås upp PDF","Välj komprimeringsnivå","Sidor att extrahera","Sidor att rotera","Rotationsvinkel","Bekräfta lösenord","PDF-lösenord","Endast PDF-filer accepteras."],"ภาษาไทย":["รวมไฟล์ PDF","แยกไฟล์ PDF","บีบอัดไฟล์ PDF","จัดระเบียบ PDF","แยกหน้า","ซ่อมแซม PDF","OCR PDF","ทำ PDF ให้แบน","PDF เป็น JPG","JPG เป็น PDF","หมุน PDF","ป้องกัน PDF","ปลดล็อก PDF","เลือกระดับการบีบอัด","หน้าที่ต้องการแยก","หน้าที่ต้องการหมุน","มุมการหมุน","ยืนยันรหัสผ่าน","รหัสผ่าน PDF","รองรับเฉพาะไฟล์ PDF"],"Türkçe":["PDF dosyalarını birleştir","PDF dosyalarını böl","PDF dosyalarını sıkıştır","PDF'yi düzenle","Sayfaları çıkar","PDF'yi onar","PDF OCR","PDF'yi düzleştir","PDF'den JPG'ye","JPG'den PDF'ye","PDF'yi döndür","PDF'yi koru","PDF kilidini aç","Sıkıştırma düzeyini seç","Çıkarılacak sayfalar","Döndürülecek sayfalar","Döndürme açısı","Parolayı onayla","PDF parolası","Yalnızca PDF dosyaları kabul edilir."],"Українська":["Об’єднати PDF-файли","Розділити PDF-файли","Стиснути PDF-файли","Упорядкувати PDF","Витягти сторінки","Відновити PDF","OCR PDF","Звести PDF","PDF у JPG","JPG у PDF","Повернути PDF","Захистити PDF","Розблокувати PDF","Виберіть рівень стиснення","Сторінки для витягування","Сторінки для повороту","Кут повороту","Підтвердьте пароль","Пароль PDF","Приймаються лише PDF-файли."],"Tiếng Việt":["Gộp tệp PDF","Tách tệp PDF","Nén tệp PDF","Sắp xếp PDF","Trích xuất trang","Sửa PDF","OCR PDF","Làm phẳng PDF","PDF sang JPG","JPG sang PDF","Xoay PDF","Bảo vệ PDF","Mở khóa PDF","Chọn mức nén","Các trang cần trích xuất","Các trang cần xoay","Góc xoay","Xác nhận mật khẩu","Mật khẩu PDF","Chỉ chấp nhận tệp PDF."],"Kiswahili":["Unganisha faili za PDF","Gawanya faili za PDF","Finya faili za PDF","Panga PDF","Toa kurasa","Rekebisha PDF","OCR ya PDF","Sawazisha PDF","PDF hadi JPG","JPG hadi PDF","Zungusha PDF","Linda PDF","Fungua PDF","Chagua kiwango cha ufinyazo","Kurasa za kutoa","Kurasa za kuzungusha","Pembe ya mzunguko","Thibitisha nenosiri","Nenosiri la PDF","Faili za PDF pekee ndizo zinazoruhusiwa."]};
  Object.entries(toolTranslationsByLanguage).forEach(([language, entries]) => {
    const dictionary = translations[language] || (translations[language] = {});
    toolTranslationKeys.forEach((key, index) => { dictionary[key] = entries[index]; });
  });
  // Shared site-shell translations are kept separate from tool-specific dictionaries.
  const siteChromeTranslations = {
    "Español": {"All Tools":"Todas las herramientas","Features":"Funciones","About":"Acerca de","Choose language":"Elegir idioma","Choose your language":"Elige tu idioma","Get Started":"Comenzar","NAVIGATION":"NAVEGACIÓN","Home":"Inicio","PDF TOOLS":"HERRAMIENTAS PDF","Search tools...":"Buscar herramientas...","Clear":"Borrar","No tools found. Try another search.":"No se encontraron herramientas. Prueba otra búsqueda.","Your documents deserve secure handling.":"Tus documentos merecen un manejo seguro.","Simple tools with a smooth experience.":"Herramientas sencillas y fáciles de usar.","Use KivPDF on desktop, tablet, or mobile.":"Usa KivPDF en computadora, tableta o móvil.","Privacy · Terms · Contact":"Privacidad · Términos · Contacto"},
    "Français": {"All Tools":"Tous les outils","Features":"Fonctionnalités","About":"À propos","Choose language":"Choisir la langue","Choose your language":"Choisissez votre langue","Get Started":"Commencer","NAVIGATION":"NAVIGATION","Home":"Accueil","PDF TOOLS":"OUTILS PDF","Search tools...":"Rechercher des outils...","Clear":"Effacer","No tools found. Try another search.":"Aucun outil trouvé. Essayez une autre recherche.","Your documents deserve secure handling.":"Vos documents méritent un traitement sécurisé.","Simple tools with a smooth experience.":"Des outils simples et une expérience fluide.","Use KivPDF on desktop, tablet, or mobile.":"Utilisez KivPDF sur ordinateur, tablette ou mobile.","Privacy · Terms · Contact":"Confidentialité · Conditions · Contact"},
    "Deutsch": {"All Tools":"Alle Werkzeuge","Features":"Funktionen","About":"Über uns","Choose language":"Sprache wählen","Choose your language":"Wähle deine Sprache","Get Started":"Loslegen","NAVIGATION":"NAVIGATION","Home":"Startseite","PDF TOOLS":"PDF-WERKZEUGE","Search tools...":"Werkzeuge suchen...","Clear":"Leeren","No tools found. Try another search.":"Keine Werkzeuge gefunden. Versuche eine andere Suche.","Your documents deserve secure handling.":"Deine Dokumente verdienen eine sichere Verarbeitung.","Simple tools with a smooth experience.":"Einfache Werkzeuge mit reibungsloser Bedienung.","Use KivPDF on desktop, tablet, or mobile.":"Nutze KivPDF auf Desktop, Tablet oder Smartphone.","Privacy · Terms · Contact":"Datenschutz · Bedingungen · Kontakt"},
    "Italiano": {"All Tools":"Tutti gli strumenti","Features":"Funzionalità","About":"Informazioni","Choose language":"Scegli lingua","Choose your language":"Scegli la tua lingua","Get Started":"Inizia","NAVIGATION":"NAVIGAZIONE","Home":"Home","PDF TOOLS":"STRUMENTI PDF","Search tools...":"Cerca strumenti...","Clear":"Cancella","No tools found. Try another search.":"Nessuno strumento trovato. Prova un'altra ricerca.","Your documents deserve secure handling.":"I tuoi documenti meritano una gestione sicura.","Simple tools with a smooth experience.":"Strumenti semplici e un'esperienza fluida.","Use KivPDF on desktop, tablet, or mobile.":"Usa KivPDF su computer, tablet o dispositivo mobile.","Privacy · Terms · Contact":"Privacy · Termini · Contatti"},
    "Português": {"All Tools":"Todas as ferramentas","Features":"Recursos","About":"Sobre","Choose language":"Escolher idioma","Choose your language":"Escolha seu idioma","Get Started":"Começar","NAVIGATION":"NAVEGAÇÃO","Home":"Início","PDF TOOLS":"FERRAMENTAS PDF","Search tools...":"Pesquisar ferramentas...","Clear":"Limpar","No tools found. Try another search.":"Nenhuma ferramenta encontrada. Tente outra pesquisa.","Your documents deserve secure handling.":"Seus documentos merecem um tratamento seguro.","Simple tools with a smooth experience.":"Ferramentas simples com uma experiência fluida.","Use KivPDF on desktop, tablet, or mobile.":"Use o KivPDF no computador, tablet ou celular.","Privacy · Terms · Contact":"Privacidade · Termos · Contato"},
    "العربية": {"All Tools":"جميع الأدوات","Features":"المميزات","About":"حول الموقع","Choose language":"اختر اللغة","Choose your language":"اختر لغتك","Get Started":"ابدأ الآن","NAVIGATION":"التنقل","Home":"الرئيسية","PDF TOOLS":"أدوات PDF","Search tools...":"ابحث عن الأدوات...","Clear":"مسح","No tools found. Try another search.":"لم يتم العثور على أدوات. جرّب بحثاً آخر.","Your documents deserve secure handling.":"تستحق مستنداتك معالجة آمنة.","Simple tools with a smooth experience.":"أدوات بسيطة وتجربة استخدام سلسة.","Use KivPDF on desktop, tablet, or mobile.":"استخدم KivPDF على الكمبيوتر أو الجهاز اللوحي أو الهاتف.","Privacy · Terms · Contact":"الخصوصية · الشروط · التواصل"},
    "日本語": {"All Tools":"すべてのツール","Features":"機能","About":"このサイトについて","Choose language":"言語を選択","Choose your language":"言語を選択してください","Get Started":"始める","NAVIGATION":"ナビゲーション","Home":"ホーム","PDF TOOLS":"PDFツール","Search tools...":"ツールを検索...","Clear":"クリア","No tools found. Try another search.":"ツールが見つかりません。別の検索をお試しください。","Your documents deserve secure handling.":"お客様の文書を安全に取り扱います。","Simple tools with a smooth experience.":"シンプルなツールと快適な操作性。","Use KivPDF on desktop, tablet, or mobile.":"パソコン、タブレット、スマートフォンでKivPDFをご利用いただけます。","Privacy · Terms · Contact":"プライバシー · 利用規約 · お問い合わせ"},
    "Русский": {"All Tools":"Все инструменты","Features":"Возможности","About":"О сервисе","Choose language":"Выбрать язык","Choose your language":"Выберите язык","Get Started":"Начать","NAVIGATION":"НАВИГАЦИЯ","Home":"Главная","PDF TOOLS":"ИНСТРУМЕНТЫ PDF","Search tools...":"Поиск инструментов...","Clear":"Очистить","No tools found. Try another search.":"Инструменты не найдены. Попробуйте другой запрос.","Your documents deserve secure handling.":"Ваши документы заслуживают безопасной обработки.","Simple tools with a smooth experience.":"Простые инструменты и удобная работа.","Use KivPDF on desktop, tablet, or mobile.":"Используйте KivPDF на компьютере, планшете или телефоне.","Privacy · Terms · Contact":"Конфиденциальность · Условия · Контакты"},
    "한국어": {"All Tools":"모든 도구","Features":"기능","About":"소개","Choose language":"언어 선택","Choose your language":"언어를 선택하세요","Get Started":"시작하기","NAVIGATION":"탐색","Home":"홈","PDF TOOLS":"PDF 도구","Search tools...":"도구 검색...","Clear":"지우기","No tools found. Try another search.":"도구를 찾을 수 없습니다. 다른 검색어를 입력하세요.","Your documents deserve secure handling.":"문서를 안전하게 처리합니다.","Simple tools with a smooth experience.":"간단한 도구와 원활한 사용 경험.","Use KivPDF on desktop, tablet, or mobile.":"데스크톱, 태블릿 또는 모바일에서 KivPDF를 사용하세요.","Privacy · Terms · Contact":"개인정보 보호 · 약관 · 문의"},
    "中文 (简体)": {"All Tools":"所有工具","Features":"功能","About":"关于","Choose language":"选择语言","Choose your language":"请选择语言","Get Started":"开始使用","NAVIGATION":"导航","Home":"首页","PDF TOOLS":"PDF 工具","Search tools...":"搜索工具...","Clear":"清除","No tools found. Try another search.":"未找到工具，请尝试其他搜索。","Your documents deserve secure handling.":"您的文档值得安全处理。","Simple tools with a smooth experience.":"简单易用，操作流畅。","Use KivPDF on desktop, tablet, or mobile.":"可在电脑、平板或手机上使用 KivPDF。","Privacy · Terms · Contact":"隐私 · 条款 · 联系我们"},
    "中文 (繁體)": {"All Tools":"所有工具","Features":"功能","About":"關於","Choose language":"選擇語言","Choose your language":"請選擇語言","Get Started":"開始使用","NAVIGATION":"導覽","Home":"首頁","PDF TOOLS":"PDF 工具","Search tools...":"搜尋工具...","Clear":"清除","No tools found. Try another search.":"找不到工具，請嘗試其他搜尋。","Your documents deserve secure handling.":"您的文件值得安全處理。","Simple tools with a smooth experience.":"簡單易用，操作流暢。","Use KivPDF on desktop, tablet, or mobile.":"可在電腦、平板或手機上使用 KivPDF。","Privacy · Terms · Contact":"隱私權 · 條款 · 聯絡我們"},
    "Български": {"All Tools":"Всички инструменти","Features":"Функции","About":"За нас","Choose language":"Избор на език","Choose your language":"Изберете език","Get Started":"Започнете","NAVIGATION":"НАВИГАЦИЯ","Home":"Начало","PDF TOOLS":"PDF ИНСТРУМЕНТИ","Search tools...":"Търсене на инструменти...","Clear":"Изчистване","No tools found. Try another search.":"Няма намерени инструменти. Опитайте друго търсене.","Your documents deserve secure handling.":"Вашите документи заслужават сигурна обработка.","Simple tools with a smooth experience.":"Лесни инструменти и удобно използване.","Use KivPDF on desktop, tablet, or mobile.":"Използвайте KivPDF на компютър, таблет или телефон.","Privacy · Terms · Contact":"Поверителност · Условия · Контакт"},
    "Català": {"All Tools":"Totes les eines","Features":"Funcions","About":"Sobre nosaltres","Choose language":"Tria l'idioma","Choose your language":"Tria el teu idioma","Get Started":"Comença","NAVIGATION":"NAVEGACIÓ","Home":"Inici","PDF TOOLS":"EINES PDF","Search tools...":"Cerca eines...","Clear":"Esborra","No tools found. Try another search.":"No s'ha trobat cap eina. Prova una altra cerca.","Your documents deserve secure handling.":"Els teus documents mereixen un tractament segur.","Simple tools with a smooth experience.":"Eines senzilles i una experiència fluida.","Use KivPDF on desktop, tablet, or mobile.":"Fes servir KivPDF a l'ordinador, tauleta o mòbil.","Privacy · Terms · Contact":"Privadesa · Condicions · Contacte"},
    "Nederlands": {"All Tools":"Alle tools","Features":"Functies","About":"Over ons","Choose language":"Taal kiezen","Choose your language":"Kies je taal","Get Started":"Aan de slag","NAVIGATION":"NAVIGATIE","Home":"Home","PDF TOOLS":"PDF-TOOLS","Search tools...":"Tools zoeken...","Clear":"Wissen","No tools found. Try another search.":"Geen tools gevonden. Probeer een andere zoekopdracht.","Your documents deserve secure handling.":"Je documenten verdienen een veilige verwerking.","Simple tools with a smooth experience.":"Eenvoudige tools met een soepele ervaring.","Use KivPDF on desktop, tablet, or mobile.":"Gebruik KivPDF op desktop, tablet of mobiel.","Privacy · Terms · Contact":"Privacy · Voorwaarden · Contact"},
    "Ελληνικά": {"All Tools":"Όλα τα εργαλεία","Features":"Δυνατότητες","About":"Σχετικά","Choose language":"Επιλογή γλώσσας","Choose your language":"Επιλέξτε γλώσσα","Get Started":"Ξεκινήστε","NAVIGATION":"ΠΛΟΗΓΗΣΗ","Home":"Αρχική","PDF TOOLS":"ΕΡΓΑΛΕΙΑ PDF","Search tools...":"Αναζήτηση εργαλείων...","Clear":"Εκκαθάριση","No tools found. Try another search.":"Δεν βρέθηκαν εργαλεία. Δοκιμάστε άλλη αναζήτηση.","Your documents deserve secure handling.":"Τα έγγραφά σας αξίζουν ασφαλή διαχείριση.","Simple tools with a smooth experience.":"Απλά εργαλεία με ομαλή εμπειρία.","Use KivPDF on desktop, tablet, or mobile.":"Χρησιμοποιήστε το KivPDF σε υπολογιστή, tablet ή κινητό.","Privacy · Terms · Contact":"Απόρρητο · Όροι · Επικοινωνία"},
    "हिन्दी": {"All Tools":"सभी टूल","Features":"विशेषताएँ","About":"हमारे बारे में","Choose language":"भाषा चुनें","Choose your language":"अपनी भाषा चुनें","Get Started":"शुरू करें","NAVIGATION":"नेविगेशन","Home":"होम","PDF TOOLS":"PDF टूल","Search tools...":"टूल खोजें...","Clear":"साफ़ करें","No tools found. Try another search.":"कोई टूल नहीं मिला। कोई अन्य खोज आज़माएँ।","Your documents deserve secure handling.":"आपके दस्तावेज़ सुरक्षित प्रबंधन के योग्य हैं।","Simple tools with a smooth experience.":"सरल टूल और सहज अनुभव।","Use KivPDF on desktop, tablet, or mobile.":"KivPDF को कंप्यूटर, टैबलेट या मोबाइल पर उपयोग करें।","Privacy · Terms · Contact":"गोपनीयता · शर्तें · संपर्क"},
    "Bahasa Indonesia": {"All Tools":"Semua Alat","Features":"Fitur","About":"Tentang","Choose language":"Pilih bahasa","Choose your language":"Pilih bahasa Anda","Get Started":"Mulai","NAVIGATION":"NAVIGASI","Home":"Beranda","PDF TOOLS":"ALAT PDF","Search tools...":"Cari alat...","Clear":"Hapus","No tools found. Try another search.":"Alat tidak ditemukan. Coba pencarian lain.","Your documents deserve secure handling.":"Dokumen Anda layak ditangani dengan aman.","Simple tools with a smooth experience.":"Alat sederhana dengan pengalaman yang lancar.","Use KivPDF on desktop, tablet, or mobile.":"Gunakan KivPDF di desktop, tablet, atau ponsel.","Privacy · Terms · Contact":"Privasi · Ketentuan · Kontak"},
    "Bahasa Melayu": {"All Tools":"Semua Alat","Features":"Ciri-ciri","About":"Perihal","Choose language":"Pilih bahasa","Choose your language":"Pilih bahasa anda","Get Started":"Mula","NAVIGATION":"NAVIGASI","Home":"Laman utama","PDF TOOLS":"ALAT PDF","Search tools...":"Cari alat...","Clear":"Kosongkan","No tools found. Try another search.":"Alat tidak ditemui. Cuba carian lain.","Your documents deserve secure handling.":"Dokumen anda wajar dikendalikan dengan selamat.","Simple tools with a smooth experience.":"Alat ringkas dengan pengalaman yang lancar.","Use KivPDF on desktop, tablet, or mobile.":"Gunakan KivPDF pada komputer, tablet atau telefon.","Privacy · Terms · Contact":"Privasi · Terma · Hubungi"},
    "Polski": {"All Tools":"Wszystkie narzędzia","Features":"Funkcje","About":"O nas","Choose language":"Wybierz język","Choose your language":"Wybierz język","Get Started":"Rozpocznij","NAVIGATION":"NAWIGACJA","Home":"Strona główna","PDF TOOLS":"NARZĘDZIA PDF","Search tools...":"Szukaj narzędzi...","Clear":"Wyczyść","No tools found. Try another search.":"Nie znaleziono narzędzi. Spróbuj innego wyszukiwania.","Your documents deserve secure handling.":"Twoje dokumenty zasługują na bezpieczne przetwarzanie.","Simple tools with a smooth experience.":"Proste narzędzia i wygodna obsługa.","Use KivPDF on desktop, tablet, or mobile.":"Korzystaj z KivPDF na komputerze, tablecie lub telefonie.","Privacy · Terms · Contact":"Prywatność · Warunki · Kontakt"},
    "Svenska": {"All Tools":"Alla verktyg","Features":"Funktioner","About":"Om oss","Choose language":"Välj språk","Choose your language":"Välj ditt språk","Get Started":"Kom igång","NAVIGATION":"NAVIGERING","Home":"Hem","PDF TOOLS":"PDF-VERKTYG","Search tools...":"Sök verktyg...","Clear":"Rensa","No tools found. Try another search.":"Inga verktyg hittades. Prova en annan sökning.","Your documents deserve secure handling.":"Dina dokument förtjänar säker hantering.","Simple tools with a smooth experience.":"Enkla verktyg med en smidig upplevelse.","Use KivPDF on desktop, tablet, or mobile.":"Använd KivPDF på dator, surfplatta eller mobil.","Privacy · Terms · Contact":"Integritet · Villkor · Kontakt"},
    "ภาษาไทย": {"All Tools":"เครื่องมือทั้งหมด","Features":"คุณสมบัติ","About":"เกี่ยวกับเรา","Choose language":"เลือกภาษา","Choose your language":"เลือกภาษาของคุณ","Get Started":"เริ่มต้นใช้งาน","NAVIGATION":"เมนูนำทาง","Home":"หน้าแรก","PDF TOOLS":"เครื่องมือ PDF","Search tools...":"ค้นหาเครื่องมือ...","Clear":"ล้าง","No tools found. Try another search.":"ไม่พบเครื่องมือ โปรดลองค้นหาใหม่","Your documents deserve secure handling.":"เอกสารของคุณควรได้รับการจัดการอย่างปลอดภัย","Simple tools with a smooth experience.":"เครื่องมือเรียบง่าย ใช้งานได้อย่างราบรื่น","Use KivPDF on desktop, tablet, or mobile.":"ใช้ KivPDF ได้บนคอมพิวเตอร์ แท็บเล็ต หรือมือถือ","Privacy · Terms · Contact":"ความเป็นส่วนตัว · ข้อกำหนด · ติดต่อ"},
    "Türkçe": {"All Tools":"Tüm Araçlar","Features":"Özellikler","About":"Hakkında","Choose language":"Dil seçin","Choose your language":"Dilinizi seçin","Get Started":"Başlayın","NAVIGATION":"GEZİNME","Home":"Ana Sayfa","PDF TOOLS":"PDF ARAÇLARI","Search tools...":"Araçları ara...","Clear":"Temizle","No tools found. Try another search.":"Araç bulunamadı. Başka bir arama deneyin.","Your documents deserve secure handling.":"Belgeleriniz güvenli işlemeyi hak eder.","Simple tools with a smooth experience.":"Kolay araçlar ve akıcı bir deneyim.","Use KivPDF on desktop, tablet, or mobile.":"KivPDF'yi masaüstünde, tablette veya mobilde kullanın.","Privacy · Terms · Contact":"Gizlilik · Koşullar · İletişim"},
    "Українська": {"All Tools":"Усі інструменти","Features":"Можливості","About":"Про нас","Choose language":"Вибрати мову","Choose your language":"Виберіть мову","Get Started":"Почати","NAVIGATION":"НАВІГАЦІЯ","Home":"Головна","PDF TOOLS":"ІНСТРУМЕНТИ PDF","Search tools...":"Пошук інструментів...","Clear":"Очистити","No tools found. Try another search.":"Інструментів не знайдено. Спробуйте інший пошук.","Your documents deserve secure handling.":"Ваші документи заслуговують на безпечну обробку.","Simple tools with a smooth experience.":"Прості інструменти та зручна робота.","Use KivPDF on desktop, tablet, or mobile.":"Користуйтеся KivPDF на комп’ютері, планшеті або телефоні.","Privacy · Terms · Contact":"Конфіденційність · Умови · Контакти"},
    "Tiếng Việt": {"All Tools":"Tất cả công cụ","Features":"Tính năng","About":"Giới thiệu","Choose language":"Chọn ngôn ngữ","Choose your language":"Chọn ngôn ngữ của bạn","Get Started":"Bắt đầu","NAVIGATION":"ĐIỀU HƯỚNG","Home":"Trang chủ","PDF TOOLS":"CÔNG CỤ PDF","Search tools...":"Tìm công cụ...","Clear":"Xóa","No tools found. Try another search.":"Không tìm thấy công cụ. Hãy thử tìm kiếm khác.","Your documents deserve secure handling.":"Tài liệu của bạn xứng đáng được xử lý an toàn.","Simple tools with a smooth experience.":"Công cụ đơn giản với trải nghiệm mượt mà.","Use KivPDF on desktop, tablet, or mobile.":"Sử dụng KivPDF trên máy tính, máy tính bảng hoặc điện thoại.","Privacy · Terms · Contact":"Quyền riêng tư · Điều khoản · Liên hệ"},
    "Kiswahili": {"All Tools":"Zana Zote","Features":"Vipengele","About":"Kuhusu","Choose language":"Chagua lugha","Choose your language":"Chagua lugha yako","Get Started":"Anza","NAVIGATION":"URAMBAZAJI","Home":"Nyumbani","PDF TOOLS":"ZANA ZA PDF","Search tools...":"Tafuta zana...","Clear":"Futa","No tools found. Try another search.":"Hakuna zana zilizopatikana. Jaribu utafutaji mwingine.","Your documents deserve secure handling.":"Hati zako zinastahili kushughulikiwa kwa usalama.","Simple tools with a smooth experience.":"Zana rahisi zenye matumizi mazuri.","Use KivPDF on desktop, tablet, or mobile.":"Tumia KivPDF kwenye kompyuta, kompyuta kibao au simu.","Privacy · Terms · Contact":"Faragha · Masharti · Mawasiliano"}
  };

  const supplementalUiKeys = ["Choose PDF Files","PDF file(s) selected","Merging PDFs...","Merge PDFs","Compress PDF files","Choose compression level","Low","Recommended","High","Light · fastest","Balanced","Maximum lossless","All levels preserve embedded image data without reducing image quality.","Pages to extract","Enter page numbers or ranges separated by commas.","Extracting Pages...","Extract Pages","Repairing PDF...","Recognition language","Force OCR","Run OCR on every page, even when the PDF already contains selectable text. This may take longer.","Processing page","Recognizing Text...","Start OCR","Note: Flattening converts pages into images. Text will no longer be selectable, and interactive form fields will not remain editable.","Flattening PDF...","Converting PDF to JPG...","Convert to JPG","Choose Images","image(s) selected","Pages to rotate","Rotation angle","90° clockwise","270° clockwise","Rotating PDF...","all or 1,3,5-8","Enter \"all\" or page numbers such as 1,3,5-8."];
  const supplementalUiTranslations = {
  "Español": [
    "Elegir archivos PDF",
    "archivo(s) PDF seleccionado(s)",
    "Combinando PDF...",
    "Combinar PDF",
    "Comprimir archivos PDF",
    "Elegir nivel de compresión",
    "Bajo",
    "Recomendado",
    "Alto",
    "Ligero · más rápido",
    "Equilibrado",
    "Máxima compresión sin pérdida",
    "Todos los niveles conservan los datos de imagen incrustados sin reducir su calidad.",
    "Páginas para extraer",
    "Introduce números o rangos de páginas separados por comas.",
    "Extrayendo páginas...",
    "Extraer páginas",
    "Reparando PDF...",
    "Idioma de reconocimiento",
    "Forzar OCR",
    "Ejecutar OCR en todas las páginas, incluso si el PDF ya contiene texto seleccionable. Puede tardar más.",
    "Procesando página",
    "Reconociendo texto...",
    "Iniciar OCR",
    "Nota: Aplanar convierte las páginas en imágenes. El texto dejará de ser seleccionable y los campos de formulario interactivos no se podrán editar.",
    "Aplanando PDF...",
    "Convirtiendo PDF a JPG...",
    "Convertir a JPG",
    "Elegir imágenes",
    "imagen(es) seleccionada(s)",
    "Páginas para girar",
    "Ángulo de rotación",
    "90° en sentido horario",
    "270° en sentido horario",
    "Girando PDF...",
    "todas o 1,3,5-8",
    "Introduce «todas» o números de página como 1,3,5-8."
  ],
  "Français": [
    "Choisir des fichiers PDF",
    "fichier(s) PDF sélectionné(s)",
    "Fusion des PDF...",
    "Fusionner les PDF",
    "Compresser les fichiers PDF",
    "Choisir le niveau de compression",
    "Faible",
    "Recommandé",
    "Élevé",
    "Léger · le plus rapide",
    "Équilibré",
    "Compression maximale sans perte",
    "Tous les niveaux préservent les images intégrées sans réduire leur qualité.",
    "Pages à extraire",
    "Saisissez des numéros ou plages de pages séparés par des virgules.",
    "Extraction des pages...",
    "Extraire les pages",
    "Réparation du PDF...",
    "Langue de reconnaissance",
    "Forcer l’OCR",
    "Lancer l’OCR sur chaque page, même si le PDF contient déjà du texte sélectionnable. Cela peut prendre plus de temps.",
    "Traitement de la page",
    "Reconnaissance du texte...",
    "Démarrer l’OCR",
    "Remarque : l’aplatissement convertit les pages en images. Le texte ne sera plus sélectionnable et les champs interactifs ne seront plus modifiables.",
    "Aplatissement du PDF...",
    "Conversion du PDF en JPG...",
    "Convertir en JPG",
    "Choisir des images",
    "image(s) sélectionnée(s)",
    "Pages à faire pivoter",
    "Angle de rotation",
    "90° horaire",
    "270° horaire",
    "Rotation du PDF...",
    "toutes ou 1,3,5-8",
    "Saisissez « toutes » ou des numéros de page, par exemple 1,3,5-8."
  ],
  "Deutsch": [
    "PDF-Dateien auswählen",
    "PDF-Datei(en) ausgewählt",
    "PDFs werden zusammengeführt...",
    "PDFs zusammenführen",
    "PDF-Dateien komprimieren",
    "Komprimierungsstufe auswählen",
    "Niedrig",
    "Empfohlen",
    "Hoch",
    "Leicht · am schnellsten",
    "Ausgewogen",
    "Maximal verlustfrei",
    "Alle Stufen erhalten eingebettete Bilddaten ohne Qualitätsverlust.",
    "Zu extrahierende Seiten",
    "Seitennummern oder Bereiche durch Kommas getrennt eingeben.",
    "Seiten werden extrahiert...",
    "Seiten extrahieren",
    "PDF wird repariert...",
    "Erkennungssprache",
    "OCR erzwingen",
    "OCR auf jeder Seite ausführen, auch wenn das PDF bereits auswählbaren Text enthält. Dies kann länger dauern.",
    "Seite wird verarbeitet",
    "Text wird erkannt...",
    "OCR starten",
    "Hinweis: Das Reduzieren wandelt Seiten in Bilder um. Text ist danach nicht mehr auswählbar und interaktive Formularfelder sind nicht mehr bearbeitbar.",
    "PDF wird reduziert...",
    "PDF wird in JPG umgewandelt...",
    "In JPG umwandeln",
    "Bilder auswählen",
    "Bild(er) ausgewählt",
    "Zu drehende Seiten",
    "Drehwinkel",
    "90° im Uhrzeigersinn",
    "270° im Uhrzeigersinn",
    "PDF wird gedreht...",
    "alle oder 1,3,5-8",
    "Gib „alle“ oder Seitenzahlen wie 1,3,5-8 ein."
  ],
  "Italiano": [
    "Scegli file PDF",
    "file PDF selezionato/i",
    "Unione dei PDF...",
    "Unisci PDF",
    "Comprimi file PDF",
    "Scegli il livello di compressione",
    "Basso",
    "Consigliato",
    "Alto",
    "Leggero · più veloce",
    "Bilanciato",
    "Massimo senza perdita",
    "Tutti i livelli mantengono i dati delle immagini incorporate senza ridurne la qualità.",
    "Pagine da estrarre",
    "Inserisci numeri o intervalli di pagine separati da virgole.",
    "Estrazione delle pagine...",
    "Estrai pagine",
    "Riparazione del PDF...",
    "Lingua di riconoscimento",
    "Forza OCR",
    "Esegui l’OCR su ogni pagina, anche se il PDF contiene già testo selezionabile. Potrebbe richiedere più tempo.",
    "Elaborazione pagina",
    "Riconoscimento del testo...",
    "Avvia OCR",
    "Nota: l’appiattimento converte le pagine in immagini. Il testo non sarà più selezionabile e i campi interattivi non saranno modificabili.",
    "Appiattimento PDF...",
    "Conversione PDF in JPG...",
    "Converti in JPG",
    "Scegli immagini",
    "immagine/i selezionata/e",
    "Pagine da ruotare",
    "Angolo di rotazione",
    "90° in senso orario",
    "270° in senso orario",
    "Rotazione PDF...",
    "tutte o 1,3,5-8",
    "Inserisci «tutte» o numeri di pagina come 1,3,5-8."
  ],
  "Português": [
    "Escolher arquivos PDF",
    "arquivo(s) PDF selecionado(s)",
    "Mesclando PDFs...",
    "Mesclar PDFs",
    "Comprimir arquivos PDF",
    "Escolher nível de compressão",
    "Baixo",
    "Recomendado",
    "Alto",
    "Leve · mais rápido",
    "Equilibrado",
    "Máximo sem perda",
    "Todos os níveis preservam os dados das imagens incorporadas sem reduzir a qualidade.",
    "Páginas para extrair",
    "Insira números ou intervalos de páginas separados por vírgulas.",
    "Extraindo páginas...",
    "Extrair páginas",
    "Reparando PDF...",
    "Idioma de reconhecimento",
    "Forçar OCR",
    "Executar OCR em todas as páginas, mesmo quando o PDF já contém texto selecionável. Isso pode demorar mais.",
    "Processando página",
    "Reconhecendo texto...",
    "Iniciar OCR",
    "Nota: achatar converte as páginas em imagens. O texto não poderá mais ser selecionado e os campos interativos não poderão ser editados.",
    "Achatar PDF...",
    "Convertendo PDF para JPG...",
    "Converter para JPG",
    "Escolher imagens",
    "imagem(ns) selecionada(s)",
    "Páginas para girar",
    "Ângulo de rotação",
    "90° no sentido horário",
    "270° no sentido horário",
    "Girando PDF...",
    "todas ou 1,3,5-8",
    "Insira «todas» ou números de página, como 1,3,5-8."
  ],
  "العربية": [
    "اختر ملفات PDF",
    "ملف/ملفات PDF محددة",
    "جارٍ دمج ملفات PDF...",
    "دمج ملفات PDF",
    "ضغط ملفات PDF",
    "اختر مستوى الضغط",
    "منخفض",
    "موصى به",
    "مرتفع",
    "خفيف · الأسرع",
    "متوازن",
    "أقصى ضغط دون فقدان",
    "تحافظ جميع المستويات على بيانات الصور المضمنة دون تقليل جودتها.",
    "الصفحات المراد استخراجها",
    "أدخل أرقام الصفحات أو نطاقاتها مفصولة بفواصل.",
    "جارٍ استخراج الصفحات...",
    "استخراج الصفحات",
    "جارٍ إصلاح PDF...",
    "لغة التعرّف",
    "فرض OCR",
    "تشغيل OCR على كل صفحة حتى إذا كان ملف PDF يحتوي بالفعل على نص قابل للتحديد. قد يستغرق ذلك وقتاً أطول.",
    "جارٍ معالجة الصفحة",
    "جارٍ التعرّف على النص...",
    "بدء OCR",
    "ملاحظة: يؤدي التسطيح إلى تحويل الصفحات إلى صور. لن يعود النص قابلاً للتحديد، ولن تبقى حقول النماذج التفاعلية قابلة للتحرير.",
    "جارٍ تسطيح PDF...",
    "جارٍ تحويل PDF إلى JPG...",
    "تحويل إلى JPG",
    "اختر الصور",
    "صورة/صور محددة",
    "الصفحات المراد تدويرها",
    "زاوية التدوير",
    "90° مع عقارب الساعة",
    "270° مع عقارب الساعة",
    "جارٍ تدوير PDF...",
    "الكل أو 1,3,5-8",
    "أدخل «الكل» أو أرقام الصفحات مثل 1,3,5-8."
  ],
  "日本語": [
    "PDFファイルを選択",
    "個のPDFファイルを選択しました",
    "PDFを結合中...",
    "PDFを結合",
    "PDFファイルを圧縮",
    "圧縮レベルを選択",
    "低",
    "おすすめ",
    "高",
    "軽量・最速",
    "バランス",
    "最大・可逆圧縮",
    "すべてのレベルで画質を落とさず、埋め込み画像データを保持します。",
    "抽出するページ",
    "ページ番号または範囲をカンマ区切りで入力してください。",
    "ページを抽出中...",
    "ページを抽出",
    "PDFを修復中...",
    "認識言語",
    "OCRを強制",
    "PDFに選択可能なテキストが含まれていても、すべてのページでOCRを実行します。時間がかかる場合があります。",
    "ページを処理中",
    "テキストを認識中...",
    "OCRを開始",
    "注意：フラット化するとページが画像に変換されます。テキストは選択できなくなり、インタラクティブなフォーム項目も編集できなくなります。",
    "PDFをフラット化中...",
    "PDFをJPGに変換中...",
    "JPGに変換",
    "画像を選択",
    "件の画像を選択しました",
    "回転するページ",
    "回転角度",
    "時計回りに90°",
    "時計回りに270°",
    "PDFを回転中...",
    "すべて または 1,3,5-8",
    "「すべて」または 1,3,5-8 のようにページ番号を入力してください。"
  ],
  "Русский": [
    "Выбрать PDF-файлы",
    "Выбрано PDF-файлов",
    "Объединение PDF...",
    "Объединить PDF",
    "Сжать PDF-файлы",
    "Выбрать уровень сжатия",
    "Низкий",
    "Рекомендуемый",
    "Высокий",
    "Лёгкий · самый быстрый",
    "Сбалансированный",
    "Максимальное сжатие без потерь",
    "Все уровни сохраняют встроенные изображения без снижения качества.",
    "Страницы для извлечения",
    "Введите номера или диапазоны страниц через запятую.",
    "Извлечение страниц...",
    "Извлечь страницы",
    "Восстановление PDF...",
    "Язык распознавания",
    "Принудительный OCR",
    "Запускать OCR на каждой странице, даже если в PDF уже есть выделяемый текст. Это может занять больше времени.",
    "Обработка страницы",
    "Распознавание текста...",
    "Запустить OCR",
    "Примечание: сведение преобразует страницы в изображения. Текст больше нельзя будет выделять, а интерактивные поля форм нельзя будет редактировать.",
    "Сведение PDF...",
    "Преобразование PDF в JPG...",
    "Преобразовать в JPG",
    "Выбрать изображения",
    "Выбрано изображений",
    "Страницы для поворота",
    "Угол поворота",
    "90° по часовой стрелке",
    "270° по часовой стрелке",
    "Поворот PDF...",
    "все или 1,3,5-8",
    "Введите «все» или номера страниц, например 1,3,5-8."
  ],
  "한국어": [
    "PDF 파일 선택",
    "개의 PDF 파일 선택됨",
    "PDF 병합 중...",
    "PDF 병합",
    "PDF 파일 압축",
    "압축 수준 선택",
    "낮음",
    "권장",
    "높음",
    "가벼움 · 가장 빠름",
    "균형",
    "최대 무손실",
    "모든 수준에서 이미지 품질을 낮추지 않고 포함된 이미지 데이터를 보존합니다.",
    "추출할 페이지",
    "쉼표로 구분하여 페이지 번호 또는 범위를 입력하세요.",
    "페이지 추출 중...",
    "페이지 추출",
    "PDF 복구 중...",
    "인식 언어",
    "OCR 강제 실행",
    "PDF에 선택 가능한 텍스트가 있어도 모든 페이지에서 OCR을 실행합니다. 시간이 더 걸릴 수 있습니다.",
    "페이지 처리 중",
    "텍스트 인식 중...",
    "OCR 시작",
    "참고: 평면화하면 페이지가 이미지로 변환됩니다. 텍스트를 더 이상 선택할 수 없으며 대화형 양식 필드도 편집할 수 없습니다.",
    "PDF 평면화 중...",
    "PDF를 JPG로 변환 중...",
    "JPG로 변환",
    "이미지 선택",
    "개 이미지 선택됨",
    "회전할 페이지",
    "회전 각도",
    "시계 방향 90°",
    "시계 방향 270°",
    "PDF 회전 중...",
    "전체 또는 1,3,5-8",
    "‘전체’ 또는 1,3,5-8과 같은 페이지 번호를 입력하세요."
  ],
  "中文 (简体)": [
    "选择 PDF 文件",
    "个 PDF 文件已选",
    "正在合并 PDF...",
    "合并 PDF",
    "压缩 PDF 文件",
    "选择压缩级别",
    "低",
    "推荐",
    "高",
    "轻量 · 最快",
    "均衡",
    "最大无损压缩",
    "所有级别都会保留嵌入的图像数据，不降低图像质量。",
    "要提取的页面",
    "输入以逗号分隔的页码或页码范围。",
    "正在提取页面...",
    "提取页面",
    "正在修复 PDF...",
    "识别语言",
    "强制 OCR",
    "即使 PDF 已包含可选文本，也对每一页运行 OCR。这可能需要更长时间。",
    "正在处理页面",
    "正在识别文本...",
    "开始 OCR",
    "注意：扁平化会将页面转换为图像。文本将无法再选择，交互式表单字段也无法继续编辑。",
    "正在扁平化 PDF...",
    "正在将 PDF 转换为 JPG...",
    "转换为 JPG",
    "选择图片",
    "张图片已选",
    "要旋转的页面",
    "旋转角度",
    "顺时针 90°",
    "顺时针 270°",
    "正在旋转 PDF...",
    "全部或 1,3,5-8",
    "输入“全部”或类似 1,3,5-8 的页码。"
  ],
  "中文 (繁體)": [
    "選擇 PDF 檔案",
    "個 PDF 檔案已選取",
    "正在合併 PDF...",
    "合併 PDF",
    "壓縮 PDF 檔案",
    "選擇壓縮等級",
    "低",
    "建議",
    "高",
    "輕量 · 最快",
    "平衡",
    "最大無損壓縮",
    "所有等級都會保留嵌入的影像資料，不降低影像品質。",
    "要擷取的頁面",
    "輸入以逗號分隔的頁碼或頁碼範圍。",
    "正在擷取頁面...",
    "擷取頁面",
    "正在修復 PDF...",
    "辨識語言",
    "強制 OCR",
    "即使 PDF 已包含可選取文字，也會對每一頁執行 OCR。這可能需要較長時間。",
    "正在處理頁面",
    "正在辨識文字...",
    "開始 OCR",
    "注意：扁平化會將頁面轉換成影像。文字將無法再選取，互動式表單欄位也無法繼續編輯。",
    "正在扁平化 PDF...",
    "正在將 PDF 轉換為 JPG...",
    "轉換為 JPG",
    "選擇圖片",
    "張圖片已選取",
    "要旋轉的頁面",
    "旋轉角度",
    "順時針 90°",
    "順時針 270°",
    "正在旋轉 PDF...",
    "全部或 1,3,5-8",
    "輸入「全部」或類似 1,3,5-8 的頁碼。"
  ],
  "Български": [
    "Изберете PDF файлове",
    "избран(и) PDF файл(ове)",
    "Обединяване на PDF...",
    "Обединяване на PDF файлове",
    "Компресиране на PDF файлове",
    "Изберете ниво на компресия",
    "Ниско",
    "Препоръчително",
    "Високо",
    "Леко · най-бързо",
    "Балансирано",
    "Максимално без загуба",
    "Всички нива запазват вградените изображения без намаляване на качеството.",
    "Страници за извличане",
    "Въведете номера или диапазони на страници, разделени със запетаи.",
    "Извличане на страници...",
    "Извличане на страници",
    "Поправка на PDF...",
    "Език за разпознаване",
    "Принудителен OCR",
    "Изпълняване на OCR на всяка страница, дори ако PDF вече съдържа избираем текст. Това може да отнеме повече време.",
    "Обработване на страница",
    "Разпознаване на текст...",
    "Стартиране на OCR",
    "Забележка: сплескването превръща страниците в изображения. Текстът вече няма да може да се избира, а интерактивните полета няма да могат да се редактират.",
    "Сплескване на PDF...",
    "Преобразуване на PDF в JPG...",
    "Преобразуване в JPG",
    "Изберете изображения",
    "избрани изображения",
    "Страници за завъртане",
    "Ъгъл на завъртане",
    "90° по часовниковата стрелка",
    "270° по часовниковата стрелка",
    "Завъртане на PDF...",
    "всички или 1,3,5-8",
    "Въведете „всички“ или номера на страници, например 1,3,5-8."
  ],
  "Català": [
    "Tria fitxers PDF",
    "fitxer(s) PDF seleccionat(s)",
    "S'estan combinant els PDF...",
    "Combina els PDF",
    "Comprimeix fitxers PDF",
    "Tria el nivell de compressió",
    "Baix",
    "Recomanat",
    "Alt",
    "Lleuger · més ràpid",
    "Equilibrat",
    "Màxim sense pèrdues",
    "Tots els nivells conserven les dades de les imatges incrustades sense reduir-ne la qualitat.",
    "Pàgines per extreure",
    "Introdueix números o intervals de pàgines separats per comes.",
    "S'estan extraient les pàgines...",
    "Extreu pàgines",
    "S'està reparant el PDF...",
    "Idioma de reconeixement",
    "Força l'OCR",
    "Executa l'OCR a totes les pàgines, encara que el PDF ja contingui text seleccionable. Pot trigar més.",
    "S'està processant la pàgina",
    "S'està reconeixent el text...",
    "Inicia l'OCR",
    "Nota: aplanar converteix les pàgines en imatges. El text ja no es podrà seleccionar i els camps interactius no es podran editar.",
    "S'està aplanant el PDF...",
    "S'està convertint el PDF a JPG...",
    "Converteix a JPG",
    "Tria imatges",
    "imatge(s) seleccionada(es)",
    "Pàgines per girar",
    "Angle de gir",
    "90° en sentit horari",
    "270° en sentit horari",
    "S'està girant el PDF...",
    "totes o 1,3,5-8",
    "Introdueix «totes» o números de pàgina com 1,3,5-8."
  ],
  "Nederlands": [
    "PDF-bestanden kiezen",
    "PDF-bestand(en) geselecteerd",
    "PDF's samenvoegen...",
    "PDF's samenvoegen",
    "PDF-bestanden comprimeren",
    "Compressieniveau kiezen",
    "Laag",
    "Aanbevolen",
    "Hoog",
    "Licht · snelst",
    "Gebalanceerd",
    "Maximaal verliesvrij",
    "Alle niveaus behouden ingesloten afbeeldingsgegevens zonder kwaliteitsverlies.",
    "Te extraheren pagina's",
    "Voer paginanummers of bereiken in, gescheiden door komma's.",
    "Pagina's extraheren...",
    "Pagina's extraheren",
    "PDF herstellen...",
    "Herkenningstaal",
    "OCR forceren",
    "Voer OCR uit op elke pagina, ook als de PDF al selecteerbare tekst bevat. Dit kan langer duren.",
    "Pagina verwerken",
    "Tekst herkennen...",
    "OCR starten",
    "Opmerking: afvlakken zet pagina's om in afbeeldingen. Tekst kan niet meer worden geselecteerd en interactieve formuliervelden blijven niet bewerkbaar.",
    "PDF afvlakken...",
    "PDF converteren naar JPG...",
    "Converteren naar JPG",
    "Afbeeldingen kiezen",
    "afbeelding(en) geselecteerd",
    "Te draaien pagina's",
    "Draaihoek",
    "90° met de klok mee",
    "270° met de klok mee",
    "PDF draaien...",
    "alle of 1,3,5-8",
    "Voer 'alle' of paginanummers in, zoals 1,3,5-8."
  ],
  "Ελληνικά": [
    "Επιλογή αρχείων PDF",
    "επιλεγμένα αρχεία PDF",
    "Συγχώνευση PDF...",
    "Συγχώνευση PDF",
    "Συμπίεση αρχείων PDF",
    "Επιλογή επιπέδου συμπίεσης",
    "Χαμηλό",
    "Προτεινόμενο",
    "Υψηλό",
    "Ελαφρύ · ταχύτερο",
    "Ισορροπημένο",
    "Μέγιστο χωρίς απώλειες",
    "Όλα τα επίπεδα διατηρούν τα ενσωματωμένα δεδομένα εικόνας χωρίς μείωση ποιότητας.",
    "Σελίδες για εξαγωγή",
    "Εισαγάγετε αριθμούς ή εύρη σελίδων χωρισμένα με κόμμα.",
    "Εξαγωγή σελίδων...",
    "Εξαγωγή σελίδων",
    "Επιδιόρθωση PDF...",
    "Γλώσσα αναγνώρισης",
    "Εξαναγκασμός OCR",
    "Εκτέλεση OCR σε κάθε σελίδα, ακόμη κι αν το PDF περιέχει ήδη επιλέξιμο κείμενο. Μπορεί να χρειαστεί περισσότερος χρόνος.",
    "Επεξεργασία σελίδας",
    "Αναγνώριση κειμένου...",
    "Έναρξη OCR",
    "Σημείωση: η ισοπέδωση μετατρέπει τις σελίδες σε εικόνες. Το κείμενο δεν θα είναι πλέον επιλέξιμο και τα διαδραστικά πεδία δεν θα επεξεργάζονται.",
    "Ισοπέδωση PDF...",
    "Μετατροπή PDF σε JPG...",
    "Μετατροπή σε JPG",
    "Επιλογή εικόνων",
    "επιλεγμένες εικόνες",
    "Σελίδες για περιστροφή",
    "Γωνία περιστροφής",
    "90° δεξιόστροφα",
    "270° δεξιόστροφα",
    "Περιστροφή PDF...",
    "όλες ή 1,3,5-8",
    "Εισαγάγετε «όλες» ή αριθμούς σελίδων όπως 1,3,5-8."
  ],
  "हिन्दी": [
    "PDF फ़ाइलें चुनें",
    "PDF फ़ाइल(ें) चुनी गईं",
    "PDF मर्ज हो रहे हैं...",
    "PDF मर्ज करें",
    "PDF फ़ाइलें संपीड़ित करें",
    "संपीड़न स्तर चुनें",
    "कम",
    "अनुशंसित",
    "अधिक",
    "हल्का · सबसे तेज़",
    "संतुलित",
    "अधिकतम बिना गुणवत्ता खोए",
    "सभी स्तर गुणवत्ता घटाए बिना एम्बेडेड छवि डेटा सुरक्षित रखते हैं।",
    "निकालने के लिए पृष्ठ",
    "कॉमा से अलग किए गए पृष्ठ नंबर या रेंज दर्ज करें।",
    "पृष्ठ निकाले जा रहे हैं...",
    "पृष्ठ निकालें",
    "PDF ठीक किया जा रहा है...",
    "पहचान भाषा",
    "OCR ज़बरदस्ती चलाएँ",
    "हर पृष्ठ पर OCR चलाएँ, भले ही PDF में पहले से चुनने योग्य टेक्स्ट हो। इसमें अधिक समय लग सकता है।",
    "पृष्ठ संसाधित हो रहा है",
    "टेक्स्ट पहचाना जा रहा है...",
    "OCR शुरू करें",
    "ध्यान दें: फ़्लैटन करने से पृष्ठ छवियों में बदल जाते हैं। टेक्स्ट चुना नहीं जा सकेगा और इंटरैक्टिव फ़ॉर्म फ़ील्ड संपादित नहीं होंगे।",
    "PDF फ़्लैटन हो रहा है...",
    "PDF को JPG में बदला जा रहा है...",
    "JPG में बदलें",
    "छवियाँ चुनें",
    "छवि(याँ) चुनी गईं",
    "घुमाने के लिए पृष्ठ",
    "घुमाने का कोण",
    "90° दक्षिणावर्त",
    "270° दक्षिणावर्त",
    "PDF घुमाया जा रहा है...",
    "सभी या 1,3,5-8",
    "‘सभी’ या 1,3,5-8 जैसे पृष्ठ नंबर दर्ज करें।"
  ],
  "Bahasa Indonesia": [
    "Pilih File PDF",
    "file PDF dipilih",
    "Menggabungkan PDF...",
    "Gabungkan PDF",
    "Kompres File PDF",
    "Pilih tingkat kompresi",
    "Rendah",
    "Disarankan",
    "Tinggi",
    "Ringan · tercepat",
    "Seimbang",
    "Maksimal tanpa kehilangan",
    "Semua tingkat mempertahankan data gambar tertanam tanpa mengurangi kualitas.",
    "Halaman yang diekstrak",
    "Masukkan nomor atau rentang halaman yang dipisahkan koma.",
    "Mengekstrak halaman...",
    "Ekstrak Halaman",
    "Memperbaiki PDF...",
    "Bahasa pengenalan",
    "Paksa OCR",
    "Jalankan OCR pada setiap halaman, meskipun PDF sudah berisi teks yang dapat dipilih. Ini mungkin memerlukan waktu lebih lama.",
    "Memproses halaman",
    "Mengenali teks...",
    "Mulai OCR",
    "Catatan: perataan mengubah halaman menjadi gambar. Teks tidak lagi dapat dipilih dan bidang formulir interaktif tidak dapat diedit.",
    "Meratakan PDF...",
    "Mengonversi PDF ke JPG...",
    "Konversi ke JPG",
    "Pilih Gambar",
    "gambar dipilih",
    "Halaman yang diputar",
    "Sudut rotasi",
    "90° searah jarum jam",
    "270° searah jarum jam",
    "Memutar PDF...",
    "semua atau 1,3,5-8",
    "Masukkan 'semua' atau nomor halaman seperti 1,3,5-8."
  ],
  "Bahasa Melayu": [
    "Pilih Fail PDF",
    "fail PDF dipilih",
    "Menggabungkan PDF...",
    "Gabungkan PDF",
    "Mampatkan Fail PDF",
    "Pilih tahap pemampatan",
    "Rendah",
    "Disyorkan",
    "Tinggi",
    "Ringan · terpantas",
    "Seimbang",
    "Maksimum tanpa kehilangan",
    "Semua tahap mengekalkan data imej terbenam tanpa mengurangkan kualiti.",
    "Halaman untuk diekstrak",
    "Masukkan nombor atau julat halaman yang dipisahkan dengan koma.",
    "Mengekstrak halaman...",
    "Ekstrak Halaman",
    "Membaiki PDF...",
    "Bahasa pengecaman",
    "Paksa OCR",
    "Jalankan OCR pada setiap halaman walaupun PDF sudah mengandungi teks yang boleh dipilih. Ini mungkin mengambil masa lebih lama.",
    "Memproses halaman",
    "Mengecam teks...",
    "Mulakan OCR",
    "Nota: perataan menukar halaman kepada imej. Teks tidak lagi boleh dipilih dan medan borang interaktif tidak boleh diedit.",
    "Meratakan PDF...",
    "Menukar PDF kepada JPG...",
    "Tukar kepada JPG",
    "Pilih Imej",
    "imej dipilih",
    "Halaman untuk diputar",
    "Sudut putaran",
    "90° mengikut arah jam",
    "270° mengikut arah jam",
    "Memutar PDF...",
    "semua atau 1,3,5-8",
    "Masukkan 'semua' atau nombor halaman seperti 1,3,5-8."
  ],
  "Polski": [
    "Wybierz pliki PDF",
    "wybranych plików PDF",
    "Łączenie plików PDF...",
    "Połącz pliki PDF",
    "Kompresuj pliki PDF",
    "Wybierz poziom kompresji",
    "Niski",
    "Zalecany",
    "Wysoki",
    "Lekki · najszybszy",
    "Zrównoważony",
    "Maksymalnie bezstratny",
    "Wszystkie poziomy zachowują osadzone dane obrazów bez obniżania jakości.",
    "Strony do wyodrębnienia",
    "Wpisz numery lub zakresy stron oddzielone przecinkami.",
    "Wyodrębnianie stron...",
    "Wyodrębnij strony",
    "Naprawianie PDF...",
    "Język rozpoznawania",
    "Wymuś OCR",
    "Uruchom OCR na każdej stronie, nawet jeśli PDF zawiera już zaznaczalny tekst. Może to potrwać dłużej.",
    "Przetwarzanie strony",
    "Rozpoznawanie tekstu...",
    "Uruchom OCR",
    "Uwaga: spłaszczanie zamienia strony na obrazy. Tekstu nie będzie można zaznaczać, a interaktywne pola formularzy nie będą edytowalne.",
    "Spłaszczanie PDF...",
    "Konwertowanie PDF do JPG...",
    "Konwertuj do JPG",
    "Wybierz obrazy",
    "wybranych obrazów",
    "Strony do obrócenia",
    "Kąt obrotu",
    "90° zgodnie z ruchem wskazówek zegara",
    "270° zgodnie z ruchem wskazówek zegara",
    "Obracanie PDF...",
    "wszystkie lub 1,3,5-8",
    "Wpisz „wszystkie” lub numery stron, np. 1,3,5-8."
  ],
  "Svenska": [
    "Välj PDF-filer",
    "PDF-fil(er) valda",
    "Slår ihop PDF-filer...",
    "Slå ihop PDF-filer",
    "Komprimera PDF-filer",
    "Välj komprimeringsnivå",
    "Låg",
    "Rekommenderad",
    "Hög",
    "Lätt · snabbast",
    "Balanserad",
    "Maximal förlustfri",
    "Alla nivåer bevarar inbäddade bilddata utan att minska bildkvaliteten.",
    "Sidor att extrahera",
    "Ange sidnummer eller intervall separerade med kommatecken.",
    "Extraherar sidor...",
    "Extrahera sidor",
    "Reparerar PDF...",
    "Igenkänningsspråk",
    "Tvinga OCR",
    "Kör OCR på varje sida även om PDF-filen redan innehåller markerbar text. Det kan ta längre tid.",
    "Bearbetar sida",
    "Identifierar text...",
    "Starta OCR",
    "Obs! Utjämning omvandlar sidor till bilder. Texten kan inte längre markeras och interaktiva formulärfält kan inte redigeras.",
    "Jämnar ut PDF...",
    "Konverterar PDF till JPG...",
    "Konvertera till JPG",
    "Välj bilder",
    "bild(er) valda",
    "Sidor att rotera",
    "Rotationsvinkel",
    "90° medurs",
    "270° medurs",
    "Roterar PDF...",
    "alla eller 1,3,5-8",
    "Ange ”alla” eller sidnummer som 1,3,5-8."
  ],
  "ภาษาไทย": [
    "เลือกไฟล์ PDF",
    "เลือกไฟล์ PDF แล้ว",
    "กำลังรวม PDF...",
    "รวม PDF",
    "บีบอัดไฟล์ PDF",
    "เลือกระดับการบีบอัด",
    "ต่ำ",
    "แนะนำ",
    "สูง",
    "เบา · เร็วที่สุด",
    "สมดุล",
    "สูงสุดแบบไม่สูญเสีย",
    "ทุกรูปแบบจะเก็บข้อมูลภาพที่ฝังไว้โดยไม่ลดคุณภาพของภาพ",
    "หน้าที่ต้องการแยก",
    "ป้อนหมายเลขหน้าหรือช่วงหน้าโดยคั่นด้วยเครื่องหมายจุลภาค",
    "กำลังแยกหน้า...",
    "แยกหน้า",
    "กำลังซ่อมแซม PDF...",
    "ภาษาสำหรับการรู้จำ",
    "บังคับใช้ OCR",
    "เรียกใช้ OCR ทุกหน้า แม้ PDF จะมีข้อความที่เลือกได้อยู่แล้ว ซึ่งอาจใช้เวลานานขึ้น",
    "กำลังประมวลผลหน้า",
    "กำลังรู้จำข้อความ...",
    "เริ่ม OCR",
    "หมายเหตุ: การทำให้แบนจะแปลงหน้าเป็นรูปภาพ ข้อความจะไม่สามารถเลือกได้อีก และช่องแบบฟอร์มโต้ตอบจะไม่สามารถแก้ไขได้",
    "กำลังทำ PDF ให้แบน...",
    "กำลังแปลง PDF เป็น JPG...",
    "แปลงเป็น JPG",
    "เลือกรูปภาพ",
    "เลือกรูปภาพแล้ว",
    "หน้าที่ต้องการหมุน",
    "องศาการหมุน",
    "90° ตามเข็มนาฬิกา",
    "270° ตามเข็มนาฬิกา",
    "กำลังหมุน PDF...",
    "ทั้งหมด หรือ 1,3,5-8",
    "ป้อน «ทั้งหมด» หรือหมายเลขหน้า เช่น 1,3,5-8"
  ],
  "Türkçe": [
    "PDF Dosyalarını Seç",
    "PDF dosyası seçildi",
    "PDF'ler birleştiriliyor...",
    "PDF'leri Birleştir",
    "PDF Dosyalarını Sıkıştır",
    "Sıkıştırma düzeyini seçin",
    "Düşük",
    "Önerilen",
    "Yüksek",
    "Hafif · en hızlı",
    "Dengeli",
    "Maksimum kayıpsız",
    "Tüm düzeyler gömülü görüntü verilerini kaliteyi düşürmeden korur.",
    "Çıkarılacak sayfalar",
    "Virgülle ayrılmış sayfa numaralarını veya aralıklarını girin.",
    "Sayfalar çıkarılıyor...",
    "Sayfaları Çıkar",
    "PDF onarılıyor...",
    "Tanıma dili",
    "OCR'ı zorla",
    "PDF zaten seçilebilir metin içerse bile her sayfada OCR çalıştırın. Bu işlem daha uzun sürebilir.",
    "Sayfa işleniyor",
    "Metin tanınıyor...",
    "OCR'ı Başlat",
    "Not: Düzleştirme sayfaları görüntülere dönüştürür. Metin artık seçilemez ve etkileşimli form alanları düzenlenemez.",
    "PDF düzleştiriliyor...",
    "PDF JPG'ye dönüştürülüyor...",
    "JPG'ye dönüştür",
    "Görselleri Seç",
    "görsel seçildi",
    "Döndürülecek sayfalar",
    "Döndürme açısı",
    "Saat yönünde 90°",
    "Saat yönünde 270°",
    "PDF döndürülüyor...",
    "tümü veya 1,3,5-8",
    "'tümü' veya 1,3,5-8 gibi sayfa numaraları girin."
  ],
  "Українська": [
    "Вибрати PDF-файли",
    "вибрано PDF-файлів",
    "Об’єднання PDF...",
    "Об’єднати PDF",
    "Стиснути PDF-файли",
    "Вибрати рівень стиснення",
    "Низький",
    "Рекомендований",
    "Високий",
    "Легкий · найшвидший",
    "Збалансований",
    "Максимальний без втрат",
    "Усі рівні зберігають вбудовані зображення без погіршення якості.",
    "Сторінки для вилучення",
    "Введіть номери або діапазони сторінок через кому.",
    "Вилучення сторінок...",
    "Вилучити сторінки",
    "Відновлення PDF...",
    "Мова розпізнавання",
    "Примусовий OCR",
    "Запускати OCR на кожній сторінці, навіть якщо PDF уже містить текст для виділення. Це може тривати довше.",
    "Обробка сторінки",
    "Розпізнавання тексту...",
    "Запустити OCR",
    "Примітка: зведення перетворює сторінки на зображення. Текст більше не можна буде виділяти, а інтерактивні поля форм не можна буде редагувати.",
    "Зведення PDF...",
    "Перетворення PDF на JPG...",
    "Перетворити на JPG",
    "Вибрати зображення",
    "вибрано зображень",
    "Сторінки для обертання",
    "Кут обертання",
    "90° за годинниковою стрілкою",
    "270° за годинниковою стрілкою",
    "Обертання PDF...",
    "усі або 1,3,5-8",
    "Введіть «усі» або номери сторінок, наприклад 1,3,5-8."
  ],
  "Tiếng Việt": [
    "Chọn tệp PDF",
    "tệp PDF đã chọn",
    "Đang gộp PDF...",
    "Gộp PDF",
    "Nén tệp PDF",
    "Chọn mức nén",
    "Thấp",
    "Đề xuất",
    "Cao",
    "Nhẹ · nhanh nhất",
    "Cân bằng",
    "Tối đa không mất dữ liệu",
    "Mọi mức đều giữ nguyên dữ liệu hình ảnh nhúng mà không giảm chất lượng.",
    "Các trang cần trích xuất",
    "Nhập số trang hoặc phạm vi, phân tách bằng dấu phẩy.",
    "Đang trích xuất trang...",
    "Trích xuất trang",
    "Đang sửa PDF...",
    "Ngôn ngữ nhận dạng",
    "Buộc OCR",
    "Chạy OCR trên mọi trang, ngay cả khi PDF đã có văn bản có thể chọn. Quá trình này có thể mất nhiều thời gian hơn.",
    "Đang xử lý trang",
    "Đang nhận dạng văn bản...",
    "Bắt đầu OCR",
    "Lưu ý: làm phẳng sẽ chuyển các trang thành hình ảnh. Văn bản sẽ không thể chọn và các trường biểu mẫu tương tác sẽ không thể chỉnh sửa.",
    "Đang làm phẳng PDF...",
    "Đang chuyển PDF sang JPG...",
    "Chuyển sang JPG",
    "Chọn hình ảnh",
    "hình ảnh đã chọn",
    "Các trang cần xoay",
    "Góc xoay",
    "90° theo chiều kim đồng hồ",
    "270° theo chiều kim đồng hồ",
    "Đang xoay PDF...",
    "tất cả hoặc 1,3,5-8",
    "Nhập 'tất cả' hoặc số trang như 1,3,5-8."
  ],
  "Kiswahili": [
    "Chagua faili za PDF",
    "faili za PDF zimechaguliwa",
    "Inaunganisha PDF...",
    "Unganisha PDF",
    "Finya faili za PDF",
    "Chagua kiwango cha kubana",
    "Chini",
    "Inapendekezwa",
    "Juu",
    "Nyepesi · haraka zaidi",
    "Sawazisha",
    "Bila upotevu wa juu zaidi",
    "Viwango vyote huhifadhi data ya picha zilizopachikwa bila kupunguza ubora.",
    "Kurasa za kutoa",
    "Weka nambari au safu za kurasa zilizotenganishwa kwa koma.",
    "Inatoa kurasa...",
    "Toa Kurasa",
    "Inarekebisha PDF...",
    "Lugha ya utambuzi",
    "Lazimisha OCR",
    "Endesha OCR kwenye kila ukurasa hata kama PDF tayari ina maandishi yanayoweza kuchaguliwa. Hii inaweza kuchukua muda zaidi.",
    "Inachakata ukurasa",
    "Inatambua maandishi...",
    "Anza OCR",
    "Dokezo: kusawazisha hubadilisha kurasa kuwa picha. Maandishi hayataweza kuchaguliwa tena na sehemu za fomu shirikishi hazitaweza kuhaririwa.",
    "Inasawazisha PDF...",
    "Inabadilisha PDF kuwa JPG...",
    "Badilisha kuwa JPG",
    "Chagua Picha",
    "picha zimechaguliwa",
    "Kurasa za kuzungusha",
    "Pembe ya mzunguko",
    "90° kuelekea saa",
    "270° kuelekea saa",
    "Inazungusha PDF...",
    "zote au 1,3,5-8",
    "Weka «zote» au nambari za kurasa kama 1,3,5-8."
  ]
};
  Object.entries(supplementalUiTranslations).forEach(([language, entries]) => {
    const dictionary = translations[language] || (translations[language] = {});
    supplementalUiKeys.forEach((key, index) => { dictionary[key] = entries[index]; });
  });

  const toolCatalogTranslations = {"العربية":{"Merge PDF":["دمج ملفات PDF","اجمع عدة ملفات PDF في ملف واحد."],"Split PDF":["تقسيم PDF","قسّم الصفحات إلى ملفات منفصلة."],"Compress PDF":["ضغط PDF","قلّل حجم ملف PDF بسهولة."],"PDF to Word":["تحويل PDF إلى Word","حوّل مستندات PDF إلى ملفات Word."],"PDF to PowerPoint":["تحويل PDF إلى PowerPoint","حوّل صفحات PDF إلى شرائح عرض."],"PDF to Excel":["تحويل PDF إلى Excel","استخرج جداول PDF إلى Excel."],"Word to PDF":["تحويل Word إلى PDF","حوّل مستندات Word إلى PDF."],"PowerPoint to PDF":["تحويل PowerPoint إلى PDF","حوّل العروض التقديمية إلى PDF."],"Excel to PDF":["تحويل Excel إلى PDF","حوّل جداول Excel إلى PDF."],"Edit PDF":["تعديل PDF","عدّل النصوص والمحتوى في ملفات PDF."],"PDF to JPG":["تحويل PDF إلى JPG","حوّل صفحات PDF إلى صور."],"JPG to PDF":["تحويل JPG إلى PDF","حوّل الصور إلى ملفات PDF."],"Sign PDF":["توقيع PDF","أضف توقيعك إلى ملف PDF."],"Watermark PDF":["علامة مائية على PDF","أضف علامة مائية إلى صفحات PDF."],"Rotate PDF":["تدوير PDF","دوّر صفحات PDF خلال ثوانٍ."],"HTML to PDF":["تحويل HTML إلى PDF","حوّل صفحات الويب وHTML إلى PDF."],"Unlock PDF":["فتح PDF","أزل القيود عن ملف PDF."],"Protect PDF":["حماية PDF","احمِ مستندات PDF الخاصة بك."],"Organize PDF":["تنظيم PDF","أعد ترتيب صفحات PDF أو احذفها."],"PDF to PDF/A":["تحويل PDF إلى PDF/A","حوّل المستندات إلى تنسيق PDF/A."],"Repair PDF":["إصلاح PDF","حاول إصلاح ملفات PDF التالفة."],"Add Page Numbers":["إضافة أرقام الصفحات","أضف أرقام الصفحات إلى ملف PDF."],"OCR PDF":["التعرّف الضوئي على PDF","تعرّف على النص داخل ملفات PDF الممسوحة ضوئياً."],"Compare PDF":["مقارنة PDF","قارن بين مستندَي PDF."],"Redact PDF":["حجب المعلومات في PDF","أخفِ المعلومات الحساسة في ملف PDF."],"Crop PDF":["اقتصاص PDF","اقتصّ هوامش صفحات PDF."],"Resize PDF":["تغيير حجم PDF","غيّر حجم صفحات PDF."],"Remove Pages":["حذف صفحات","احذف الصفحات غير المطلوبة من PDF."],"Extract Pages":["استخراج صفحات","استخرج صفحات محددة من ملف PDF."],"Flatten PDF":["تسطيح PDF","حوّل صفحات PDF إلى صور مدمجة."],"Extract Images":["استخراج الصور","استخرج الصور المضمّنة في ملف PDF."],"Edit Metadata":["تعديل البيانات الوصفية","عدّل عنوان PDF وتفاصيل المستند."]}};
  Object.assign(toolCatalogTranslations, {"Español":{"Merge PDF":["Combinar PDF","Combina varios archivos PDF en uno."],"Split PDF":["Dividir PDF","Separa las páginas en archivos individuales."],"Compress PDF":["Comprimir PDF","Reduce fácilmente el tamaño del archivo PDF."],"PDF to Word":["PDF a Word","Convierte documentos PDF a Word."],"PDF to PowerPoint":["PDF a PowerPoint","Convierte páginas PDF en diapositivas."],"PDF to Excel":["PDF a Excel","Extrae tablas PDF a Excel."],"Word to PDF":["Word a PDF","Convierte documentos Word a PDF."],"PowerPoint to PDF":["PowerPoint a PDF","Convierte presentaciones a PDF."],"Excel to PDF":["Excel a PDF","Convierte hojas de Excel a PDF."],"Edit PDF":["Editar PDF","Edita texto y contenido de archivos PDF."],"PDF to JPG":["PDF a JPG","Convierte páginas PDF en imágenes."],"JPG to PDF":["JPG a PDF","Convierte imágenes en archivos PDF."],"Sign PDF":["Firmar PDF","Añade tu firma a un PDF."],"Watermark PDF":["Marca de agua en PDF","Añade una marca de agua a las páginas PDF."],"Rotate PDF":["Girar PDF","Gira páginas PDF en segundos."],"HTML to PDF":["HTML a PDF","Convierte páginas web y HTML a PDF."],"Unlock PDF":["Desbloquear PDF","Elimina las restricciones del PDF."],"Protect PDF":["Proteger PDF","Protege tus documentos PDF."],"Organize PDF":["Organizar PDF","Reordena o elimina páginas PDF."],"PDF to PDF/A":["PDF a PDF/A","Convierte documentos al formato PDF/A."],"Repair PDF":["Reparar PDF","Intenta reparar documentos PDF dañados."],"Add Page Numbers":["Añadir números de página","Añade números de página a tu PDF."],"OCR PDF":["OCR de PDF","Reconoce texto en archivos PDF escaneados."],"Compare PDF":["Comparar PDF","Compara dos documentos PDF."],"Redact PDF":["Ocultar datos en PDF","Oculta información confidencial en un PDF."],"Crop PDF":["Recortar PDF","Recorta los márgenes de las páginas PDF."],"Resize PDF":["Cambiar tamaño de PDF","Cambia el tamaño de las páginas PDF."],"Remove Pages":["Eliminar páginas","Elimina páginas no deseadas de un PDF."],"Extract Pages":["Extraer páginas","Extrae páginas seleccionadas de un PDF."],"Flatten PDF":["Aplanar PDF","Convierte páginas PDF en imágenes integradas."],"Extract Images":["Extraer imágenes","Extrae imágenes incrustadas en un PDF."],"Edit Metadata":["Editar metadatos","Edita el título y los detalles del documento."]},"Français":{"Merge PDF":["Fusionner PDF","Fusionnez plusieurs fichiers PDF en un seul."],"Split PDF":["Diviser PDF","Séparez les pages en fichiers individuels."],"Compress PDF":["Compresser PDF","Réduisez facilement la taille du fichier PDF."],"PDF to Word":["PDF en Word","Convertissez des documents PDF en Word."],"PDF to PowerPoint":["PDF en PowerPoint","Convertissez des pages PDF en diapositives."],"PDF to Excel":["PDF en Excel","Extrayez les tableaux PDF vers Excel."],"Word to PDF":["Word en PDF","Convertissez des documents Word en PDF."],"PowerPoint to PDF":["PowerPoint en PDF","Convertissez des présentations en PDF."],"Excel to PDF":["Excel en PDF","Convertissez des feuilles Excel en PDF."],"Edit PDF":["Modifier PDF","Modifiez le texte et le contenu des fichiers PDF."],"PDF to JPG":["PDF en JPG","Convertissez chaque page PDF en image."],"JPG to PDF":["JPG en PDF","Transformez des images en fichiers PDF."],"Sign PDF":["Signer PDF","Ajoutez votre signature à un PDF."],"Watermark PDF":["Filigrane PDF","Ajoutez un filigrane aux pages PDF."],"Rotate PDF":["Faire pivoter PDF","Faites pivoter les pages PDF en quelques secondes."],"HTML to PDF":["HTML en PDF","Convertissez des pages web et du HTML en PDF."],"Unlock PDF":["Déverrouiller PDF","Supprimez les restrictions d’un PDF."],"Protect PDF":["Protéger PDF","Sécurisez vos documents PDF."],"Organize PDF":["Organiser PDF","Réorganisez ou supprimez des pages PDF."],"PDF to PDF/A":["PDF en PDF/A","Convertissez des documents au format PDF/A."],"Repair PDF":["Réparer PDF","Essayez de réparer des documents PDF endommagés."],"Add Page Numbers":["Ajouter des numéros de page","Ajoutez des numéros de page à votre PDF."],"OCR PDF":["OCR PDF","Reconnaissez le texte des PDF numérisés."],"Compare PDF":["Comparer PDF","Comparez deux documents PDF."],"Redact PDF":["Masquer des données PDF","Masquez les informations sensibles d’un PDF."],"Crop PDF":["Rogner PDF","Recadrez les marges des pages PDF."],"Resize PDF":["Redimensionner PDF","Modifiez la taille des pages PDF."],"Remove Pages":["Supprimer des pages","Supprimez les pages inutiles d’un PDF."],"Extract Pages":["Extraire des pages","Extrayez les pages sélectionnées d’un PDF."],"Flatten PDF":["Aplatir PDF","Transformez les pages PDF en images intégrées."],"Extract Images":["Extraire des images","Extrayez les images intégrées dans un PDF."],"Edit Metadata":["Modifier les métadonnées","Modifiez le titre et les détails du document."]},"Deutsch":{"Merge PDF":["PDF zusammenführen","Führe mehrere PDF-Dateien zu einer zusammen."],"Split PDF":["PDF teilen","Teile Seiten in einzelne Dateien auf."],"Compress PDF":["PDF komprimieren","Verringere die Größe deiner PDF-Datei ganz einfach."],"PDF to Word":["PDF zu Word","Wandle PDF-Dokumente in Word um."],"PDF to PowerPoint":["PDF zu PowerPoint","Wandle PDF-Seiten in Folien um."],"PDF to Excel":["PDF zu Excel","Extrahiere PDF-Tabellen nach Excel."],"Word to PDF":["Word zu PDF","Wandle Word-Dokumente in PDF um."],"PowerPoint to PDF":["PowerPoint zu PDF","Wandle Präsentationen in PDF um."],"Excel to PDF":["Excel zu PDF","Wandle Excel-Tabellen in PDF um."],"Edit PDF":["PDF bearbeiten","Bearbeite Text und Inhalte in PDF-Dateien."],"PDF to JPG":["PDF zu JPG","Wandle PDF-Seiten in Bilder um."],"JPG to PDF":["JPG zu PDF","Wandle Bilder in PDF-Dateien um."],"Sign PDF":["PDF unterschreiben","Füge einem PDF deine Unterschrift hinzu."],"Watermark PDF":["PDF-Wasserzeichen","Füge PDF-Seiten ein Wasserzeichen hinzu."],"Rotate PDF":["PDF drehen","Drehe PDF-Seiten in Sekunden."],"HTML to PDF":["HTML zu PDF","Wandle Webseiten und HTML in PDF um."],"Unlock PDF":["PDF entsperren","Entferne PDF-Beschränkungen."],"Protect PDF":["PDF schützen","Schütze deine PDF-Dokumente."],"Organize PDF":["PDF organisieren","Ordne PDF-Seiten neu oder entferne sie."],"PDF to PDF/A":["PDF zu PDF/A","Wandle Dokumente in das PDF/A-Format um."],"Repair PDF":["PDF reparieren","Versuche, beschädigte PDF-Dokumente zu reparieren."],"Add Page Numbers":["Seitenzahlen hinzufügen","Füge deinem PDF Seitenzahlen hinzu."],"OCR PDF":["PDF-OCR","Erkenne Text in gescannten PDF-Dateien."],"Compare PDF":["PDF vergleichen","Vergleiche zwei PDF-Dokumente."],"Redact PDF":["PDF schwärzen","Verdecke vertrauliche Informationen in einem PDF."],"Crop PDF":["PDF zuschneiden","Schneide die Ränder von PDF-Seiten zu."],"Resize PDF":["PDF-Größe ändern","Ändere die Größe von PDF-Seiten."],"Remove Pages":["Seiten entfernen","Lösche unerwünschte PDF-Seiten."],"Extract Pages":["Seiten extrahieren","Extrahiere ausgewählte Seiten aus einem PDF."],"Flatten PDF":["PDF reduzieren","Wandle PDF-Seiten in eingebettete Bilder um."],"Extract Images":["Bilder extrahieren","Extrahiere in einem PDF eingebettete Bilder."],"Edit Metadata":["Metadaten bearbeiten","Bearbeite den PDF-Titel und Dokumentdetails."]},"Italiano":{"Merge PDF":["Unisci PDF","Unisci più file PDF in uno solo."],"Split PDF":["Dividi PDF","Separa le pagine in file individuali."],"Compress PDF":["Comprimi PDF","Riduci facilmente le dimensioni del file PDF."],"PDF to Word":["PDF in Word","Converti documenti PDF in Word."],"PDF to PowerPoint":["PDF in PowerPoint","Converti le pagine PDF in diapositive."],"PDF to Excel":["PDF in Excel","Estrai le tabelle PDF in Excel."],"Word to PDF":["Word in PDF","Converti documenti Word in PDF."],"PowerPoint to PDF":["PowerPoint in PDF","Converti presentazioni in PDF."],"Excel to PDF":["Excel in PDF","Converti fogli Excel in PDF."],"Edit PDF":["Modifica PDF","Modifica testo e contenuto dei file PDF."],"PDF to JPG":["PDF in JPG","Converti le pagine PDF in immagini."],"JPG to PDF":["JPG in PDF","Trasforma le immagini in file PDF."],"Sign PDF":["Firma PDF","Aggiungi la tua firma a un PDF."],"Watermark PDF":["Filigrana PDF","Aggiungi una filigrana alle pagine PDF."],"Rotate PDF":["Ruota PDF","Ruota le pagine PDF in pochi secondi."],"HTML to PDF":["HTML in PDF","Converti pagine web e HTML in PDF."],"Unlock PDF":["Sblocca PDF","Rimuovi le restrizioni del PDF."],"Protect PDF":["Proteggi PDF","Proteggi i tuoi documenti PDF."],"Organize PDF":["Organizza PDF","Riordina o rimuovi le pagine PDF."],"PDF to PDF/A":["PDF in PDF/A","Converti documenti nel formato PDF/A."],"Repair PDF":["Ripara PDF","Prova a riparare documenti PDF danneggiati."],"Add Page Numbers":["Aggiungi numeri di pagina","Aggiungi numeri di pagina al PDF."],"OCR PDF":["OCR PDF","Riconosci il testo nei PDF scansionati."],"Compare PDF":["Confronta PDF","Confronta due documenti PDF."],"Redact PDF":["Oscura dati PDF","Nascondi le informazioni sensibili in un PDF."],"Crop PDF":["Ritaglia PDF","Ritaglia i margini delle pagine PDF."],"Resize PDF":["Ridimensiona PDF","Modifica le dimensioni delle pagine PDF."],"Remove Pages":["Rimuovi pagine","Elimina le pagine indesiderate da un PDF."],"Extract Pages":["Estrai pagine","Estrai le pagine selezionate da un PDF."],"Flatten PDF":["Appiattisci PDF","Converti le pagine PDF in immagini incorporate."],"Extract Images":["Estrai immagini","Estrai le immagini incorporate in un PDF."],"Edit Metadata":["Modifica metadati","Modifica il titolo e i dettagli del documento."]},"Português":{"Merge PDF":["Juntar PDF","Combine vários arquivos PDF em um só."],"Split PDF":["Dividir PDF","Separe páginas em arquivos individuais."],"Compress PDF":["Comprimir PDF","Reduza facilmente o tamanho do arquivo PDF."],"PDF to Word":["PDF para Word","Converta documentos PDF para Word."],"PDF to PowerPoint":["PDF para PowerPoint","Converta páginas PDF em slides."],"PDF to Excel":["PDF para Excel","Extraia tabelas de PDF para Excel."],"Word to PDF":["Word para PDF","Converta documentos Word para PDF."],"PowerPoint to PDF":["PowerPoint para PDF","Converta apresentações para PDF."],"Excel to PDF":["Excel para PDF","Converta planilhas Excel para PDF."],"Edit PDF":["Editar PDF","Edite textos e conteúdos de arquivos PDF."],"PDF to JPG":["PDF para JPG","Converta páginas PDF em imagens."],"JPG to PDF":["JPG para PDF","Transforme imagens em arquivos PDF."],"Sign PDF":["Assinar PDF","Adicione sua assinatura a um PDF."],"Watermark PDF":["Marca d’água em PDF","Adicione uma marca d’água às páginas PDF."],"Rotate PDF":["Girar PDF","Gire páginas PDF em segundos."],"HTML to PDF":["HTML para PDF","Converta páginas da web e HTML para PDF."],"Unlock PDF":["Desbloquear PDF","Remova as restrições do PDF."],"Protect PDF":["Proteger PDF","Proteja seus documentos PDF."],"Organize PDF":["Organizar PDF","Reordene ou remova páginas PDF."],"PDF to PDF/A":["PDF para PDF/A","Converta documentos para o formato PDF/A."],"Repair PDF":["Reparar PDF","Tente reparar documentos PDF danificados."],"Add Page Numbers":["Adicionar números de página","Adicione números de página ao PDF."],"OCR PDF":["OCR de PDF","Reconheça texto em PDFs digitalizados."],"Compare PDF":["Comparar PDFs","Compare dois documentos PDF."],"Redact PDF":["Ocultar dados no PDF","Oculte informações confidenciais em um PDF."],"Crop PDF":["Recortar PDF","Recorte as margens das páginas PDF."],"Resize PDF":["Redimensionar PDF","Altere o tamanho das páginas PDF."],"Remove Pages":["Remover páginas","Exclua páginas indesejadas de um PDF."],"Extract Pages":["Extrair páginas","Extraia páginas selecionadas de um PDF."],"Flatten PDF":["Achatar PDF","Converta páginas PDF em imagens incorporadas."],"Extract Images":["Extrair imagens","Extraia imagens incorporadas em um PDF."],"Edit Metadata":["Editar metadados","Edite o título e os detalhes do documento."]}} );
  Object.assign(toolCatalogTranslations, {"日本語":{"Merge PDF":["PDFを結合","複数のPDFファイルを1つにまとめます。"],"Split PDF":["PDFを分割","ページを個別のファイルに分割します。"],"Compress PDF":["PDFを圧縮","PDFファイルのサイズを簡単に小さくします。"],"PDF to Word":["PDFからWord","PDF文書をWordに変換します。"],"PDF to PowerPoint":["PDFからPowerPoint","PDFページをスライドに変換します。"],"PDF to Excel":["PDFからExcel","PDFの表をExcelに抽出します。"],"Word to PDF":["WordからPDF","Word文書をPDFに変換します。"],"PowerPoint to PDF":["PowerPointからPDF","プレゼンテーションをPDFに変換します。"],"Excel to PDF":["ExcelからPDF","ExcelシートをPDFに変換します。"],"Edit PDF":["PDFを編集","PDFファイルのテキストや内容を編集します。"],"PDF to JPG":["PDFからJPG","PDFの各ページを画像に変換します。"],"JPG to PDF":["JPGからPDF","画像をPDFファイルに変換します。"],"Sign PDF":["PDFに署名","PDFに署名を追加します。"],"Watermark PDF":["PDFに透かし","PDFページに透かしを追加します。"],"Rotate PDF":["PDFを回転","PDFページをすばやく回転します。"],"HTML to PDF":["HTMLからPDF","ウェブページやHTMLをPDFに変換します。"],"Unlock PDF":["PDFのロック解除","PDFの制限を解除します。"],"Protect PDF":["PDFを保護","PDF文書を保護します。"],"Organize PDF":["PDFを整理","PDFページを並べ替えたり削除したりします。"],"PDF to PDF/A":["PDFからPDF/A","文書をPDF/A形式に変換します。"],"Repair PDF":["PDFを修復","破損したPDF文書の修復を試みます。"],"Add Page Numbers":["ページ番号を追加","PDFにページ番号を追加します。"],"OCR PDF":["PDFのOCR","スキャンしたPDFのテキストを認識します。"],"Compare PDF":["PDFを比較","2つのPDF文書を比較します。"],"Redact PDF":["PDFの情報を墨消し","PDF内の機密情報を隠します。"],"Crop PDF":["PDFをトリミング","PDFページの余白を切り取ります。"],"Resize PDF":["PDFのサイズを変更","PDFページのサイズを変更します。"],"Remove Pages":["ページを削除","不要なPDFページを削除します。"],"Extract Pages":["ページを抽出","PDFから選択したページを抽出します。"],"Flatten PDF":["PDFをフラット化","PDFページを画像として固定します。"],"Extract Images":["画像を抽出","PDFに埋め込まれた画像を抽出します。"],"Edit Metadata":["メタデータを編集","PDFのタイトルと文書情報を編集します。"]},"Русский":{"Merge PDF":["Объединить PDF","Объедините несколько PDF-файлов в один."],"Split PDF":["Разделить PDF","Разделите страницы на отдельные файлы."],"Compress PDF":["Сжать PDF","Легко уменьшите размер PDF-файла."],"PDF to Word":["PDF в Word","Преобразуйте PDF-документы в Word."],"PDF to PowerPoint":["PDF в PowerPoint","Преобразуйте страницы PDF в слайды."],"PDF to Excel":["PDF в Excel","Извлеките таблицы из PDF в Excel."],"Word to PDF":["Word в PDF","Преобразуйте документы Word в PDF."],"PowerPoint to PDF":["PowerPoint в PDF","Преобразуйте презентации в PDF."],"Excel to PDF":["Excel в PDF","Преобразуйте таблицы Excel в PDF."],"Edit PDF":["Редактировать PDF","Редактируйте текст и содержимое PDF-файлов."],"PDF to JPG":["PDF в JPG","Преобразуйте страницы PDF в изображения."],"JPG to PDF":["JPG в PDF","Преобразуйте изображения в PDF-файлы."],"Sign PDF":["Подписать PDF","Добавьте подпись в PDF."],"Watermark PDF":["Водяной знак PDF","Добавьте водяной знак на страницы PDF."],"Rotate PDF":["Повернуть PDF","Поворачивайте страницы PDF за секунды."],"HTML to PDF":["HTML в PDF","Преобразуйте веб-страницы и HTML в PDF."],"Unlock PDF":["Разблокировать PDF","Снимите ограничения PDF."],"Protect PDF":["Защитить PDF","Защитите документы PDF."],"Organize PDF":["Упорядочить PDF","Меняйте порядок страниц PDF или удаляйте их."],"PDF to PDF/A":["PDF в PDF/A","Преобразуйте документы в формат PDF/A."],"Repair PDF":["Восстановить PDF","Попробуйте восстановить повреждённые PDF-документы."],"Add Page Numbers":["Добавить номера страниц","Добавьте номера страниц в PDF."],"OCR PDF":["OCR PDF","Распознавайте текст в отсканированных PDF-файлах."],"Compare PDF":["Сравнить PDF","Сравните два PDF-документа."],"Redact PDF":["Скрыть данные в PDF","Скройте конфиденциальную информацию в PDF."],"Crop PDF":["Обрезать PDF","Обрежьте поля страниц PDF."],"Resize PDF":["Изменить размер PDF","Измените размер страниц PDF."],"Remove Pages":["Удалить страницы","Удалите ненужные страницы из PDF."],"Extract Pages":["Извлечь страницы","Извлеките выбранные страницы из PDF."],"Flatten PDF":["Свести PDF","Преобразуйте страницы PDF во встроенные изображения."],"Extract Images":["Извлечь изображения","Извлеките изображения, встроенные в PDF."],"Edit Metadata":["Изменить метаданные","Измените название PDF и сведения о документе."]},"한국어":{"Merge PDF":["PDF 병합","여러 PDF 파일을 하나로 합칩니다."],"Split PDF":["PDF 분할","페이지를 개별 파일로 분리합니다."],"Compress PDF":["PDF 압축","PDF 파일 크기를 간편하게 줄입니다."],"PDF to Word":["PDF를 Word로","PDF 문서를 Word로 변환합니다."],"PDF to PowerPoint":["PDF를 PowerPoint로","PDF 페이지를 슬라이드로 변환합니다."],"PDF to Excel":["PDF를 Excel로","PDF 표를 Excel로 추출합니다."],"Word to PDF":["Word를 PDF로","Word 문서를 PDF로 변환합니다."],"PowerPoint to PDF":["PowerPoint를 PDF로","프레젠테이션을 PDF로 변환합니다."],"Excel to PDF":["Excel을 PDF로","Excel 스프레드시트를 PDF로 변환합니다."],"Edit PDF":["PDF 편집","PDF 파일의 텍스트와 내용을 편집합니다."],"PDF to JPG":["PDF를 JPG로","PDF의 모든 페이지를 이미지로 변환합니다."],"JPG to PDF":["JPG를 PDF로","이미지를 PDF 파일로 변환합니다."],"Sign PDF":["PDF 서명","PDF에 서명을 추가합니다."],"Watermark PDF":["PDF 워터마크","PDF 페이지에 워터마크를 추가합니다."],"Rotate PDF":["PDF 회전","PDF 페이지를 빠르게 회전합니다."],"HTML to PDF":["HTML을 PDF로","웹 페이지와 HTML을 PDF로 변환합니다."],"Unlock PDF":["PDF 잠금 해제","PDF 제한을 해제합니다."],"Protect PDF":["PDF 보호","PDF 문서를 보호합니다."],"Organize PDF":["PDF 정리","PDF 페이지 순서를 바꾸거나 삭제합니다."],"PDF to PDF/A":["PDF를 PDF/A로","문서를 PDF/A 형식으로 변환합니다."],"Repair PDF":["PDF 복구","손상된 PDF 문서 복구를 시도합니다."],"Add Page Numbers":["페이지 번호 추가","PDF에 페이지 번호를 추가합니다."],"OCR PDF":["PDF OCR","스캔한 PDF 페이지의 텍스트를 인식합니다."],"Compare PDF":["PDF 비교","두 PDF 문서를 비교합니다."],"Redact PDF":["PDF 정보 가리기","PDF의 민감한 정보를 가립니다."],"Crop PDF":["PDF 자르기","PDF 페이지 여백을 자릅니다."],"Resize PDF":["PDF 크기 조정","PDF 페이지 크기를 변경합니다."],"Remove Pages":["페이지 제거","PDF에서 불필요한 페이지를 삭제합니다."],"Extract Pages":["페이지 추출","PDF에서 선택한 페이지를 추출합니다."],"Flatten PDF":["PDF 평탄화","PDF 페이지를 이미지로 고정합니다."],"Extract Images":["이미지 추출","PDF에 포함된 이미지를 추출합니다."],"Edit Metadata":["메타데이터 편집","PDF 제목과 문서 세부 정보를 편집합니다."]},"中文 (简体)":{"Merge PDF":["合并 PDF","将多个 PDF 文件合并为一个。"],"Split PDF":["拆分 PDF","将页面拆分为单独的文件。"],"Compress PDF":["压缩 PDF","轻松减小 PDF 文件大小。"],"PDF to Word":["PDF 转 Word","将 PDF 文档转换为 Word。"],"PDF to PowerPoint":["PDF 转 PowerPoint","将 PDF 页面转换为幻灯片。"],"PDF to Excel":["PDF 转 Excel","将 PDF 表格提取到 Excel。"],"Word to PDF":["Word 转 PDF","将 Word 文档转换为 PDF。"],"PowerPoint to PDF":["PowerPoint 转 PDF","将演示文稿转换为 PDF。"],"Excel to PDF":["Excel 转 PDF","将 Excel 工作表转换为 PDF。"],"Edit PDF":["编辑 PDF","编辑 PDF 文件中的文本和内容。"],"PDF to JPG":["PDF 转 JPG","将 PDF 的每一页转换为图片。"],"JPG to PDF":["JPG 转 PDF","将图片转换为 PDF 文件。"],"Sign PDF":["签署 PDF","在 PDF 中添加签名。"],"Watermark PDF":["PDF 添加水印","为 PDF 页面添加水印。"],"Rotate PDF":["旋转 PDF","快速旋转 PDF 页面。"],"HTML to PDF":["HTML 转 PDF","将网页和 HTML 转换为 PDF。"],"Unlock PDF":["解锁 PDF","移除 PDF 的限制。"],"Protect PDF":["保护 PDF","保护你的 PDF 文档。"],"Organize PDF":["整理 PDF","重新排列或删除 PDF 页面。"],"PDF to PDF/A":["PDF 转 PDF/A","将文档转换为 PDF/A 格式。"],"Repair PDF":["修复 PDF","尝试修复损坏的 PDF 文档。"],"Add Page Numbers":["添加页码","为 PDF 添加页码。"],"OCR PDF":["PDF OCR","识别扫描版 PDF 页面中的文字。"],"Compare PDF":["比较 PDF","比较两个 PDF 文档。"],"Redact PDF":["涂黑 PDF 信息","遮盖 PDF 中的敏感信息。"],"Crop PDF":["裁剪 PDF","裁剪 PDF 页面的边距。"],"Resize PDF":["调整 PDF 大小","更改 PDF 页面的大小。"],"Remove Pages":["删除页面","删除 PDF 中不需要的页面。"],"Extract Pages":["提取页面","从 PDF 中提取选定页面。"],"Flatten PDF":["扁平化 PDF","将 PDF 页面转换为固定图像。"],"Extract Images":["提取图片","提取 PDF 中嵌入的图片。"],"Edit Metadata":["编辑元数据","编辑 PDF 标题和文档详细信息。"]},"中文 (繁體)":{"Merge PDF":["合併 PDF","將多個 PDF 檔案合併成一個。"],"Split PDF":["分割 PDF","將頁面分割成個別檔案。"],"Compress PDF":["壓縮 PDF","輕鬆縮小 PDF 檔案大小。"],"PDF to Word":["PDF 轉 Word","將 PDF 文件轉換為 Word。"],"PDF to PowerPoint":["PDF 轉 PowerPoint","將 PDF 頁面轉換為投影片。"],"PDF to Excel":["PDF 轉 Excel","將 PDF 表格擷取至 Excel。"],"Word to PDF":["Word 轉 PDF","將 Word 文件轉換為 PDF。"],"PowerPoint to PDF":["PowerPoint 轉 PDF","將簡報轉換為 PDF。"],"Excel to PDF":["Excel 轉 PDF","將 Excel 工作表轉換為 PDF。"],"Edit PDF":["編輯 PDF","編輯 PDF 檔案中的文字與內容。"],"PDF to JPG":["PDF 轉 JPG","將 PDF 的每一頁轉換成圖片。"],"JPG to PDF":["JPG 轉 PDF","將圖片轉換成 PDF 檔案。"],"Sign PDF":["簽署 PDF","在 PDF 中加入簽名。"],"Watermark PDF":["PDF 加浮水印","為 PDF 頁面加入浮水印。"],"Rotate PDF":["旋轉 PDF","快速旋轉 PDF 頁面。"],"HTML to PDF":["HTML 轉 PDF","將網頁和 HTML 轉換為 PDF。"],"Unlock PDF":["解除 PDF 鎖定","移除 PDF 的限制。"],"Protect PDF":["保護 PDF","保護你的 PDF 文件。"],"Organize PDF":["整理 PDF","重新排列或移除 PDF 頁面。"],"PDF to PDF/A":["PDF 轉 PDF/A","將文件轉換為 PDF/A 格式。"],"Repair PDF":["修復 PDF","嘗試修復損壞的 PDF 文件。"],"Add Page Numbers":["新增頁碼","為 PDF 加入頁碼。"],"OCR PDF":["PDF OCR","辨識掃描 PDF 頁面中的文字。"],"Compare PDF":["比較 PDF","比較兩份 PDF 文件。"],"Redact PDF":["遮蔽 PDF 資訊","遮蔽 PDF 中的機密資訊。"],"Crop PDF":["裁切 PDF","裁切 PDF 頁面邊界。"],"Resize PDF":["調整 PDF 大小","變更 PDF 頁面大小。"],"Remove Pages":["移除頁面","刪除 PDF 中不需要的頁面。"],"Extract Pages":["擷取頁面","從 PDF 擷取選取的頁面。"],"Flatten PDF":["扁平化 PDF","將 PDF 頁面轉換為固定影像。"],"Extract Images":["擷取圖片","擷取 PDF 中內嵌的圖片。"],"Edit Metadata":["編輯中繼資料","編輯 PDF 標題與文件詳細資料。"]}} );
  Object.assign(toolCatalogTranslations, {"Български":{"Merge PDF":["Обединяване на PDF","Обединете няколко PDF файла в един."],"Split PDF":["Разделяне на PDF","Разделете страниците в отделни файлове."],"Compress PDF":["Компресиране на PDF","Намалете лесно размера на PDF файла."],"PDF to Word":["PDF към Word","Преобразувайте PDF документи в Word."],"PDF to PowerPoint":["PDF към PowerPoint","Преобразувайте PDF страници в слайдове."],"PDF to Excel":["PDF към Excel","Извлечете PDF таблици в Excel."],"Word to PDF":["Word към PDF","Преобразувайте Word документи в PDF."],"PowerPoint to PDF":["PowerPoint към PDF","Преобразувайте презентации в PDF."],"Excel to PDF":["Excel към PDF","Преобразувайте Excel таблици в PDF."],"Edit PDF":["Редактиране на PDF","Редактирайте текста и съдържанието на PDF файлове."],"PDF to JPG":["PDF към JPG","Преобразувайте PDF страниците в изображения."],"JPG to PDF":["JPG към PDF","Превърнете изображенията в PDF файлове."],"Sign PDF":["Подписване на PDF","Добавете подписа си към PDF."],"Watermark PDF":["Воден знак на PDF","Добавете воден знак към PDF страниците."],"Rotate PDF":["Завъртане на PDF","Завъртете PDF страниците за секунди."],"HTML to PDF":["HTML към PDF","Преобразувайте уеб страници и HTML в PDF."],"Unlock PDF":["Отключване на PDF","Премахнете ограниченията на PDF."],"Protect PDF":["Защита на PDF","Защитете PDF документите си."],"Organize PDF":["Организиране на PDF","Пренаредете или премахнете PDF страници."],"PDF to PDF/A":["PDF към PDF/A","Преобразувайте документи във формат PDF/A."],"Repair PDF":["Поправка на PDF","Опитайте да поправите повредени PDF документи."],"Add Page Numbers":["Добавяне на номера на страници","Добавете номера на страници към PDF."],"OCR PDF":["OCR на PDF","Разпознайте текста в сканирани PDF файлове."],"Compare PDF":["Сравняване на PDF","Сравнете два PDF документа."],"Redact PDF":["Заличаване на данни в PDF","Скрийте поверителна информация в PDF."],"Crop PDF":["Изрязване на PDF","Изрежете полетата на PDF страниците."],"Resize PDF":["Преоразмеряване на PDF","Променете размера на PDF страниците."],"Remove Pages":["Премахване на страници","Изтрийте нежелани страници от PDF."],"Extract Pages":["Извличане на страници","Извлечете избрани страници от PDF."],"Flatten PDF":["Сплескване на PDF","Преобразувайте PDF страниците във вградени изображения."],"Extract Images":["Извличане на изображения","Извлечете изображенията, вградени в PDF."],"Edit Metadata":["Редактиране на метаданни","Редактирайте заглавието и данните на документа."]},"Català":{"Merge PDF":["Combinar PDF","Combina diversos fitxers PDF en un de sol."],"Split PDF":["Dividir PDF","Separa les pàgines en fitxers individuals."],"Compress PDF":["Comprimir PDF","Redueix fàcilment la mida del fitxer PDF."],"PDF to Word":["PDF a Word","Converteix documents PDF a Word."],"PDF to PowerPoint":["PDF a PowerPoint","Converteix pàgines PDF en diapositives."],"PDF to Excel":["PDF a Excel","Extreu taules PDF cap a Excel."],"Word to PDF":["Word a PDF","Converteix documents Word a PDF."],"PowerPoint to PDF":["PowerPoint a PDF","Converteix presentacions a PDF."],"Excel to PDF":["Excel a PDF","Converteix fulls d’Excel a PDF."],"Edit PDF":["Editar PDF","Edita el text i el contingut dels fitxers PDF."],"PDF to JPG":["PDF a JPG","Converteix les pàgines PDF en imatges."],"JPG to PDF":["JPG a PDF","Converteix imatges en fitxers PDF."],"Sign PDF":["Signar PDF","Afegeix la teva signatura a un PDF."],"Watermark PDF":["Marca d’aigua al PDF","Afegeix una marca d’aigua a les pàgines PDF."],"Rotate PDF":["Girar PDF","Gira pàgines PDF en segons."],"HTML to PDF":["HTML a PDF","Converteix pàgines web i HTML a PDF."],"Unlock PDF":["Desbloquejar PDF","Elimina les restriccions del PDF."],"Protect PDF":["Protegir PDF","Protegeix els teus documents PDF."],"Organize PDF":["Organitzar PDF","Reordena o elimina pàgines PDF."],"PDF to PDF/A":["PDF a PDF/A","Converteix documents al format PDF/A."],"Repair PDF":["Reparar PDF","Prova de reparar documents PDF malmesos."],"Add Page Numbers":["Afegir números de pàgina","Afegeix números de pàgina al PDF."],"OCR PDF":["OCR de PDF","Reconeix el text dels PDF escanejats."],"Compare PDF":["Comparar PDF","Compara dos documents PDF."],"Redact PDF":["Ocultar dades del PDF","Oculta informació confidencial d’un PDF."],"Crop PDF":["Retallar PDF","Retalla els marges de les pàgines PDF."],"Resize PDF":["Canviar la mida del PDF","Canvia la mida de les pàgines PDF."],"Remove Pages":["Eliminar pàgines","Elimina pàgines no desitjades d’un PDF."],"Extract Pages":["Extreure pàgines","Extreu pàgines seleccionades d’un PDF."],"Flatten PDF":["Aplanar PDF","Converteix pàgines PDF en imatges integrades."],"Extract Images":["Extreure imatges","Extreu imatges incrustades en un PDF."],"Edit Metadata":["Editar metadades","Edita el títol i els detalls del document."]},"Nederlands":{"Merge PDF":["PDF samenvoegen","Voeg meerdere PDF-bestanden samen tot één bestand."],"Split PDF":["PDF splitsen","Splits pagina's op in afzonderlijke bestanden."],"Compress PDF":["PDF comprimeren","Verklein eenvoudig de grootte van je PDF-bestand."],"PDF to Word":["PDF naar Word","Zet PDF-documenten om naar Word."],"PDF to PowerPoint":["PDF naar PowerPoint","Zet PDF-pagina's om naar dia's."],"PDF to Excel":["PDF naar Excel","Haal PDF-tabellen op naar Excel."],"Word to PDF":["Word naar PDF","Zet Word-documenten om naar PDF."],"PowerPoint to PDF":["PowerPoint naar PDF","Zet presentaties om naar PDF."],"Excel to PDF":["Excel naar PDF","Zet Excel-spreadsheets om naar PDF."],"Edit PDF":["PDF bewerken","Bewerk tekst en inhoud in PDF-bestanden."],"PDF to JPG":["PDF naar JPG","Zet elke PDF-pagina om naar een afbeelding."],"JPG to PDF":["JPG naar PDF","Zet afbeeldingen om naar PDF-bestanden."],"Sign PDF":["PDF ondertekenen","Voeg je handtekening toe aan een PDF."],"Watermark PDF":["PDF-watermerk","Voeg een watermerk toe aan PDF-pagina's."],"Rotate PDF":["PDF draaien","Draai PDF-pagina's in enkele seconden."],"HTML to PDF":["HTML naar PDF","Zet webpagina's en HTML om naar PDF."],"Unlock PDF":["PDF ontgrendelen","Verwijder PDF-beperkingen."],"Protect PDF":["PDF beveiligen","Beveilig je PDF-documenten."],"Organize PDF":["PDF ordenen","Rangschik of verwijder PDF-pagina's."],"PDF to PDF/A":["PDF naar PDF/A","Zet documenten om naar PDF/A-formaat."],"Repair PDF":["PDF repareren","Probeer beschadigde PDF-documenten te herstellen."],"Add Page Numbers":["Paginanummers toevoegen","Voeg paginanummers toe aan je PDF."],"OCR PDF":["PDF-OCR","Herken tekst in gescande PDF-bestanden."],"Compare PDF":["PDF vergelijken","Vergelijk twee PDF-documenten."],"Redact PDF":["PDF-gegevens afschermen","Maak gevoelige informatie in een PDF onzichtbaar."],"Crop PDF":["PDF bijsnijden","Snijd de marges van PDF-pagina's bij."],"Resize PDF":["PDF-formaat wijzigen","Wijzig het formaat van PDF-pagina's."],"Remove Pages":["Pagina's verwijderen","Verwijder ongewenste pagina's uit een PDF."],"Extract Pages":["Pagina's extraheren","Haal geselecteerde pagina's uit een PDF."],"Flatten PDF":["PDF afvlakken","Zet PDF-pagina's om in vaste afbeeldingen."],"Extract Images":["Afbeeldingen extraheren","Haal ingesloten afbeeldingen uit een PDF."],"Edit Metadata":["Metadata bewerken","Bewerk de PDF-titel en documentgegevens."]},"Ελληνικά":{"Merge PDF":["Συγχώνευση PDF","Συνδυάστε πολλά αρχεία PDF σε ένα."],"Split PDF":["Διαχωρισμός PDF","Χωρίστε τις σελίδες σε ξεχωριστά αρχεία."],"Compress PDF":["Συμπίεση PDF","Μειώστε εύκολα το μέγεθος του αρχείου PDF."],"PDF to Word":["PDF σε Word","Μετατρέψτε έγγραφα PDF σε Word."],"PDF to PowerPoint":["PDF σε PowerPoint","Μετατρέψτε σελίδες PDF σε διαφάνειες."],"PDF to Excel":["PDF σε Excel","Εξαγάγετε πίνακες PDF στο Excel."],"Word to PDF":["Word σε PDF","Μετατρέψτε έγγραφα Word σε PDF."],"PowerPoint to PDF":["PowerPoint σε PDF","Μετατρέψτε παρουσιάσεις σε PDF."],"Excel to PDF":["Excel σε PDF","Μετατρέψτε φύλλα Excel σε PDF."],"Edit PDF":["Επεξεργασία PDF","Επεξεργαστείτε κείμενο και περιεχόμενο αρχείων PDF."],"PDF to JPG":["PDF σε JPG","Μετατρέψτε κάθε σελίδα PDF σε εικόνα."],"JPG to PDF":["JPG σε PDF","Μετατρέψτε εικόνες σε αρχεία PDF."],"Sign PDF":["Υπογραφή PDF","Προσθέστε την υπογραφή σας σε PDF."],"Watermark PDF":["Υδατογράφημα PDF","Προσθέστε υδατογράφημα στις σελίδες PDF."],"Rotate PDF":["Περιστροφή PDF","Περιστρέψτε σελίδες PDF σε δευτερόλεπτα."],"HTML to PDF":["HTML σε PDF","Μετατρέψτε ιστοσελίδες και HTML σε PDF."],"Unlock PDF":["Ξεκλείδωμα PDF","Αφαιρέστε τους περιορισμούς του PDF."],"Protect PDF":["Προστασία PDF","Προστατέψτε τα έγγραφα PDF σας."],"Organize PDF":["Οργάνωση PDF","Αναδιατάξτε ή αφαιρέστε σελίδες PDF."],"PDF to PDF/A":["PDF σε PDF/A","Μετατρέψτε έγγραφα σε μορφή PDF/A."],"Repair PDF":["Επιδιόρθωση PDF","Προσπαθήστε να επιδιορθώσετε κατεστραμμένα έγγραφα PDF."],"Add Page Numbers":["Προσθήκη αριθμών σελίδων","Προσθέστε αριθμούς σελίδων στο PDF."],"OCR PDF":["OCR PDF","Αναγνωρίστε κείμενο σε σαρωμένα αρχεία PDF."],"Compare PDF":["Σύγκριση PDF","Συγκρίνετε δύο έγγραφα PDF."],"Redact PDF":["Απόκρυψη δεδομένων PDF","Αποκρύψτε ευαίσθητες πληροφορίες σε PDF."],"Crop PDF":["Περικοπή PDF","Περικόψτε τα περιθώρια των σελίδων PDF."],"Resize PDF":["Αλλαγή μεγέθους PDF","Αλλάξτε το μέγεθος των σελίδων PDF."],"Remove Pages":["Αφαίρεση σελίδων","Διαγράψτε ανεπιθύμητες σελίδες από PDF."],"Extract Pages":["Εξαγωγή σελίδων","Εξαγάγετε επιλεγμένες σελίδες από PDF."],"Flatten PDF":["Ισοπέδωση PDF","Μετατρέψτε σελίδες PDF σε ενσωματωμένες εικόνες."],"Extract Images":["Εξαγωγή εικόνων","Εξαγάγετε εικόνες ενσωματωμένες σε PDF."],"Edit Metadata":["Επεξεργασία μεταδεδομένων","Επεξεργαστείτε τον τίτλο και τα στοιχεία του εγγράφου."]},"हिन्दी":{"Merge PDF":["PDF मर्ज करें","कई PDF फ़ाइलों को एक फ़ाइल में जोड़ें।"],"Split PDF":["PDF विभाजित करें","पेजों को अलग-अलग फ़ाइलों में बाँटें।"],"Compress PDF":["PDF संपीड़ित करें","PDF फ़ाइल का आकार आसानी से कम करें।"],"PDF to Word":["PDF से Word","PDF दस्तावेज़ों को Word में बदलें।"],"PDF to PowerPoint":["PDF से PowerPoint","PDF पेजों को स्लाइड में बदलें।"],"PDF to Excel":["PDF से Excel","PDF तालिकाओं को Excel में निकालें।"],"Word to PDF":["Word से PDF","Word दस्तावेज़ों को PDF में बदलें।"],"PowerPoint to PDF":["PowerPoint से PDF","प्रेज़ेंटेशन को PDF में बदलें।"],"Excel to PDF":["Excel से PDF","Excel स्प्रेडशीट को PDF में बदलें।"],"Edit PDF":["PDF संपादित करें","PDF फ़ाइलों का टेक्स्ट और सामग्री संपादित करें।"],"PDF to JPG":["PDF से JPG","PDF के हर पेज को चित्र में बदलें।"],"JPG to PDF":["JPG से PDF","चित्रों को PDF फ़ाइलों में बदलें।"],"Sign PDF":["PDF पर हस्ताक्षर करें","PDF में अपना हस्ताक्षर जोड़ें।"],"Watermark PDF":["PDF वॉटरमार्क","PDF पेजों पर वॉटरमार्क जोड़ें।"],"Rotate PDF":["PDF घुमाएँ","PDF पेजों को कुछ ही सेकंड में घुमाएँ।"],"HTML to PDF":["HTML से PDF","वेब पेज और HTML को PDF में बदलें।"],"Unlock PDF":["PDF अनलॉक करें","PDF की पाबंदियाँ हटाएँ।"],"Protect PDF":["PDF सुरक्षित करें","अपने PDF दस्तावेज़ों को सुरक्षित करें।"],"Organize PDF":["PDF व्यवस्थित करें","PDF पेजों का क्रम बदलें या हटाएँ।"],"PDF to PDF/A":["PDF से PDF/A","दस्तावेज़ों को PDF/A फ़ॉर्मेट में बदलें।"],"Repair PDF":["PDF सुधारें","क्षतिग्रस्त PDF दस्तावेज़ों को सुधारने का प्रयास करें।"],"Add Page Numbers":["पेज नंबर जोड़ें","PDF में पेज नंबर जोड़ें।"],"OCR PDF":["PDF OCR","स्कैन किए गए PDF पेजों में टेक्स्ट पहचानें।"],"Compare PDF":["PDF की तुलना करें","दो PDF दस्तावेज़ों की तुलना करें।"],"Redact PDF":["PDF जानकारी छिपाएँ","PDF में संवेदनशील जानकारी छिपाएँ।"],"Crop PDF":["PDF क्रॉप करें","PDF पेजों के किनारे काटें।"],"Resize PDF":["PDF का आकार बदलें","PDF पेजों का आकार बदलें।"],"Remove Pages":["पेज हटाएँ","PDF से अनचाहे पेज हटाएँ।"],"Extract Pages":["पेज निकालें","PDF से चुने हुए पेज निकालें।"],"Flatten PDF":["PDF फ्लैटन करें","PDF पेजों को स्थिर चित्रों में बदलें।"],"Extract Images":["चित्र निकालें","PDF में एम्बेड किए गए चित्र निकालें।"],"Edit Metadata":["मेटाडेटा संपादित करें","PDF शीर्षक और दस्तावेज़ विवरण संपादित करें।"]}} );
  Object.assign(toolCatalogTranslations, {"Bahasa Indonesia":{"Merge PDF":["Gabungkan PDF","Gabungkan beberapa file PDF menjadi satu."],"Split PDF":["Pisahkan PDF","Pisahkan halaman menjadi file terpisah."],"Compress PDF":["Kompres PDF","Kurangi ukuran file PDF dengan mudah."],"PDF to Word":["PDF ke Word","Ubah dokumen PDF menjadi Word."],"PDF to PowerPoint":["PDF ke PowerPoint","Ubah halaman PDF menjadi slide."],"PDF to Excel":["PDF ke Excel","Ekstrak tabel PDF ke Excel."],"Word to PDF":["Word ke PDF","Ubah dokumen Word menjadi PDF."],"PowerPoint to PDF":["PowerPoint ke PDF","Ubah presentasi menjadi PDF."],"Excel to PDF":["Excel ke PDF","Ubah lembar kerja Excel menjadi PDF."],"Edit PDF":["Edit PDF","Edit teks dan konten dalam file PDF."],"PDF to JPG":["PDF ke JPG","Ubah setiap halaman PDF menjadi gambar."],"JPG to PDF":["JPG ke PDF","Ubah gambar menjadi file PDF."],"Sign PDF":["Tanda Tangani PDF","Tambahkan tanda tangan Anda ke PDF."],"Watermark PDF":["Tanda Air PDF","Tambahkan tanda air ke halaman PDF."],"Rotate PDF":["Putar PDF","Putar halaman PDF dalam hitungan detik."],"HTML to PDF":["HTML ke PDF","Ubah halaman web dan HTML menjadi PDF."],"Unlock PDF":["Buka Kunci PDF","Hapus batasan pada PDF."],"Protect PDF":["Lindungi PDF","Lindungi dokumen PDF Anda."],"Organize PDF":["Atur PDF","Susun ulang atau hapus halaman PDF."],"PDF to PDF/A":["PDF ke PDF/A","Ubah dokumen ke format PDF/A."],"Repair PDF":["Perbaiki PDF","Coba perbaiki dokumen PDF yang rusak."],"Add Page Numbers":["Tambah Nomor Halaman","Tambahkan nomor halaman ke PDF."],"OCR PDF":["OCR PDF","Kenali teks dalam halaman PDF hasil pemindaian."],"Compare PDF":["Bandingkan PDF","Bandingkan dua dokumen PDF."],"Redact PDF":["Samarkan Data PDF","Samarkan informasi sensitif dalam PDF."],"Crop PDF":["Potong PDF","Potong margin halaman PDF."],"Resize PDF":["Ubah Ukuran PDF","Ubah ukuran halaman PDF."],"Remove Pages":["Hapus Halaman","Hapus halaman yang tidak diperlukan dari PDF."],"Extract Pages":["Ekstrak Halaman","Ekstrak halaman tertentu dari PDF."],"Flatten PDF":["Ratakan PDF","Ubah halaman PDF menjadi gambar tetap."],"Extract Images":["Ekstrak Gambar","Ekstrak gambar yang disematkan dalam PDF."],"Edit Metadata":["Edit Metadata","Edit judul PDF dan detail dokumen."]},"Bahasa Melayu":{"Merge PDF":["Gabungkan PDF","Gabungkan beberapa fail PDF menjadi satu."],"Split PDF":["Pisahkan PDF","Pisahkan halaman kepada fail berasingan."],"Compress PDF":["Mampatkan PDF","Kurangkan saiz fail PDF dengan mudah."],"PDF to Word":["PDF ke Word","Tukar dokumen PDF kepada Word."],"PDF to PowerPoint":["PDF ke PowerPoint","Tukar halaman PDF kepada slaid."],"PDF to Excel":["PDF ke Excel","Ekstrak jadual PDF ke Excel."],"Word to PDF":["Word ke PDF","Tukar dokumen Word kepada PDF."],"PowerPoint to PDF":["PowerPoint ke PDF","Tukar pembentangan kepada PDF."],"Excel to PDF":["Excel ke PDF","Tukar hamparan Excel kepada PDF."],"Edit PDF":["Edit PDF","Edit teks dan kandungan dalam fail PDF."],"PDF to JPG":["PDF ke JPG","Tukar setiap halaman PDF kepada imej."],"JPG to PDF":["JPG ke PDF","Tukar imej kepada fail PDF."],"Sign PDF":["Tandatangan PDF","Tambahkan tandatangan anda pada PDF."],"Watermark PDF":["Tera Air PDF","Tambahkan tera air pada halaman PDF."],"Rotate PDF":["Putar PDF","Putar halaman PDF dalam beberapa saat."],"HTML to PDF":["HTML ke PDF","Tukar halaman web dan HTML kepada PDF."],"Unlock PDF":["Buka Kunci PDF","Buang sekatan PDF."],"Protect PDF":["Lindungi PDF","Lindungi dokumen PDF anda."],"Organize PDF":["Susun PDF","Susun semula atau buang halaman PDF."],"PDF to PDF/A":["PDF ke PDF/A","Tukar dokumen kepada format PDF/A."],"Repair PDF":["Baiki PDF","Cuba baiki dokumen PDF yang rosak."],"Add Page Numbers":["Tambah Nombor Halaman","Tambahkan nombor halaman pada PDF."],"OCR PDF":["OCR PDF","Kenal pasti teks dalam PDF yang diimbas."],"Compare PDF":["Bandingkan PDF","Bandingkan dua dokumen PDF."],"Redact PDF":["Lindungi Maklumat PDF","Sembunyikan maklumat sensitif dalam PDF."],"Crop PDF":["Pangkas PDF","Pangkas jidar halaman PDF."],"Resize PDF":["Ubah Saiz PDF","Ubah saiz halaman PDF."],"Remove Pages":["Buang Halaman","Padam halaman yang tidak diperlukan daripada PDF."],"Extract Pages":["Ekstrak Halaman","Ekstrak halaman terpilih daripada PDF."],"Flatten PDF":["Ratakan PDF","Tukar halaman PDF kepada imej kekal."],"Extract Images":["Ekstrak Imej","Ekstrak imej yang dibenamkan dalam PDF."],"Edit Metadata":["Edit Metadata","Edit tajuk PDF dan butiran dokumen."]},"Polski":{"Merge PDF":["Połącz PDF","Połącz wiele plików PDF w jeden."],"Split PDF":["Podziel PDF","Podziel strony na osobne pliki."],"Compress PDF":["Kompresuj PDF","Łatwo zmniejsz rozmiar pliku PDF."],"PDF to Word":["PDF do Word","Konwertuj dokumenty PDF do Worda."],"PDF to PowerPoint":["PDF do PowerPoint","Konwertuj strony PDF na slajdy."],"PDF to Excel":["PDF do Excel","Wyodrębnij tabele PDF do Excela."],"Word to PDF":["Word do PDF","Konwertuj dokumenty Word do PDF."],"PowerPoint to PDF":["PowerPoint do PDF","Konwertuj prezentacje do PDF."],"Excel to PDF":["Excel do PDF","Konwertuj arkusze Excel do PDF."],"Edit PDF":["Edytuj PDF","Edytuj tekst i zawartość plików PDF."],"PDF to JPG":["PDF do JPG","Konwertuj każdą stronę PDF na obraz."],"JPG to PDF":["JPG do PDF","Zamień obrazy na pliki PDF."],"Sign PDF":["Podpisz PDF","Dodaj swój podpis do pliku PDF."],"Watermark PDF":["Znak wodny PDF","Dodaj znak wodny do stron PDF."],"Rotate PDF":["Obróć PDF","Obracaj strony PDF w kilka sekund."],"HTML to PDF":["HTML do PDF","Konwertuj strony internetowe i HTML do PDF."],"Unlock PDF":["Odblokuj PDF","Usuń ograniczenia pliku PDF."],"Protect PDF":["Chroń PDF","Chroń swoje dokumenty PDF."],"Organize PDF":["Organizuj PDF","Zmieniaj kolejność lub usuwaj strony PDF."],"PDF to PDF/A":["PDF do PDF/A","Konwertuj dokumenty do formatu PDF/A."],"Repair PDF":["Napraw PDF","Spróbuj naprawić uszkodzone dokumenty PDF."],"Add Page Numbers":["Dodaj numery stron","Dodaj numery stron do pliku PDF."],"OCR PDF":["OCR PDF","Rozpoznawaj tekst na zeskanowanych stronach PDF."],"Compare PDF":["Porównaj PDF","Porównaj dwa dokumenty PDF."],"Redact PDF":["Ukryj dane w PDF","Ukryj poufne informacje w pliku PDF."],"Crop PDF":["Przytnij PDF","Przytnij marginesy stron PDF."],"Resize PDF":["Zmień rozmiar PDF","Zmień rozmiar stron PDF."],"Remove Pages":["Usuń strony","Usuń niepotrzebne strony z pliku PDF."],"Extract Pages":["Wyodrębnij strony","Wyodrębnij wybrane strony z pliku PDF."],"Flatten PDF":["Spłaszcz PDF","Zamień strony PDF na nieruchome obrazy."],"Extract Images":["Wyodrębnij obrazy","Wyodrębnij obrazy osadzone w pliku PDF."],"Edit Metadata":["Edytuj metadane","Edytuj tytuł PDF i szczegóły dokumentu."]},"Svenska":{"Merge PDF":["Slå ihop PDF","Slå ihop flera PDF-filer till en."],"Split PDF":["Dela PDF","Dela upp sidor i separata filer."],"Compress PDF":["Komprimera PDF","Minska enkelt storleken på PDF-filen."],"PDF to Word":["PDF till Word","Konvertera PDF-dokument till Word."],"PDF to PowerPoint":["PDF till PowerPoint","Konvertera PDF-sidor till bilder för presentationer."],"PDF to Excel":["PDF till Excel","Extrahera PDF-tabeller till Excel."],"Word to PDF":["Word till PDF","Konvertera Word-dokument till PDF."],"PowerPoint to PDF":["PowerPoint till PDF","Konvertera presentationer till PDF."],"Excel to PDF":["Excel till PDF","Konvertera Excel-kalkylblad till PDF."],"Edit PDF":["Redigera PDF","Redigera text och innehåll i PDF-filer."],"PDF to JPG":["PDF till JPG","Konvertera varje PDF-sida till en bild."],"JPG to PDF":["JPG till PDF","Gör om bilder till PDF-filer."],"Sign PDF":["Signera PDF","Lägg till din signatur i en PDF."],"Watermark PDF":["Vattenstämpel i PDF","Lägg till en vattenstämpel på PDF-sidor."],"Rotate PDF":["Rotera PDF","Rotera PDF-sidor på några sekunder."],"HTML to PDF":["HTML till PDF","Konvertera webbsidor och HTML till PDF."],"Unlock PDF":["Lås upp PDF","Ta bort PDF-begränsningar."],"Protect PDF":["Skydda PDF","Skydda dina PDF-dokument."],"Organize PDF":["Ordna PDF","Ordna om eller ta bort PDF-sidor."],"PDF to PDF/A":["PDF till PDF/A","Konvertera dokument till PDF/A-format."],"Repair PDF":["Reparera PDF","Försök reparera skadade PDF-dokument."],"Add Page Numbers":["Lägg till sidnummer","Lägg till sidnummer i din PDF."],"OCR PDF":["OCR för PDF","Känn igen text i skannade PDF-filer."],"Compare PDF":["Jämför PDF","Jämför två PDF-dokument."],"Redact PDF":["Maskera PDF-information","Dölj känslig information i en PDF."],"Crop PDF":["Beskär PDF","Beskär marginalerna på PDF-sidor."],"Resize PDF":["Ändra storlek på PDF","Ändra storleken på PDF-sidor."],"Remove Pages":["Ta bort sidor","Ta bort oönskade sidor från en PDF."],"Extract Pages":["Extrahera sidor","Extrahera valda sidor från en PDF."],"Flatten PDF":["Platta till PDF","Gör om PDF-sidor till fasta bilder."],"Extract Images":["Extrahera bilder","Extrahera inbäddade bilder från en PDF."],"Edit Metadata":["Redigera metadata","Redigera PDF-titel och dokumentinformation."]},"ภาษาไทย":{"Merge PDF":["รวม PDF","รวมไฟล์ PDF หลายไฟล์เป็นไฟล์เดียว"],"Split PDF":["แยก PDF","แยกหน้าออกเป็นไฟล์แยกกัน"],"Compress PDF":["บีบอัด PDF","ลดขนาดไฟล์ PDF ได้อย่างง่ายดาย"],"PDF to Word":["PDF เป็น Word","แปลงเอกสาร PDF เป็น Word"],"PDF to PowerPoint":["PDF เป็น PowerPoint","แปลงหน้า PDF เป็นสไลด์"],"PDF to Excel":["PDF เป็น Excel","ดึงตารางจาก PDF ไปยัง Excel"],"Word to PDF":["Word เป็น PDF","แปลงเอกสาร Word เป็น PDF"],"PowerPoint to PDF":["PowerPoint เป็น PDF","แปลงงานนำเสนอเป็น PDF"],"Excel to PDF":["Excel เป็น PDF","แปลงสเปรดชีต Excel เป็น PDF"],"Edit PDF":["แก้ไข PDF","แก้ไขข้อความและเนื้อหาในไฟล์ PDF"],"PDF to JPG":["PDF เป็น JPG","แปลงทุกหน้าของ PDF เป็นรูปภาพ"],"JPG to PDF":["JPG เป็น PDF","แปลงรูปภาพเป็นไฟล์ PDF"],"Sign PDF":["ลงนาม PDF","เพิ่มลายเซ็นของคุณลงใน PDF"],"Watermark PDF":["ลายน้ำ PDF","เพิ่มลายน้ำให้หน้า PDF"],"Rotate PDF":["หมุน PDF","หมุนหน้า PDF ได้ในไม่กี่วินาที"],"HTML to PDF":["HTML เป็น PDF","แปลงเว็บเพจและ HTML เป็น PDF"],"Unlock PDF":["ปลดล็อก PDF","นำข้อจำกัดของ PDF ออก"],"Protect PDF":["ป้องกัน PDF","ปกป้องเอกสาร PDF ของคุณ"],"Organize PDF":["จัดระเบียบ PDF","จัดเรียงใหม่หรือลบหน้า PDF"],"PDF to PDF/A":["PDF เป็น PDF/A","แปลงเอกสารเป็นรูปแบบ PDF/A"],"Repair PDF":["ซ่อมแซม PDF","ลองซ่อมแซมเอกสาร PDF ที่เสียหาย"],"Add Page Numbers":["เพิ่มเลขหน้า","เพิ่มเลขหน้าให้ PDF"],"OCR PDF":["OCR PDF","อ่านข้อความจากหน้า PDF ที่สแกนไว้"],"Compare PDF":["เปรียบเทียบ PDF","เปรียบเทียบเอกสาร PDF สองไฟล์"],"Redact PDF":["ปกปิดข้อมูล PDF","ปกปิดข้อมูลที่ละเอียดอ่อนใน PDF"],"Crop PDF":["ครอบตัด PDF","ครอบตัดขอบหน้าของ PDF"],"Resize PDF":["ปรับขนาด PDF","เปลี่ยนขนาดหน้าของ PDF"],"Remove Pages":["ลบหน้า","ลบหน้าที่ไม่ต้องการออกจาก PDF"],"Extract Pages":["แยกหน้า","แยกหน้าที่เลือกจาก PDF"],"Flatten PDF":["ทำ PDF ให้แบน","แปลงหน้า PDF เป็นรูปภาพแบบฝัง"],"Extract Images":["แยกรูปภาพ","แยกรูปภาพที่ฝังอยู่ใน PDF"],"Edit Metadata":["แก้ไขข้อมูลเมตา","แก้ไขชื่อเรื่องและรายละเอียดเอกสาร PDF"]}} );
  Object.assign(toolCatalogTranslations, {"Türkçe":{"Merge PDF":["PDF Birleştir","Birden fazla PDF dosyasını tek dosyada birleştirin."],"Split PDF":["PDF Böl","Sayfaları ayrı dosyalara bölün."],"Compress PDF":["PDF Sıkıştır","PDF dosyasının boyutunu kolayca küçültün."],"PDF to Word":["PDF'den Word'e","PDF belgelerini Word'e dönüştürün."],"PDF to PowerPoint":["PDF'den PowerPoint'e","PDF sayfalarını slaytlara dönüştürün."],"PDF to Excel":["PDF'den Excel'e","PDF tablolarını Excel'e aktarın."],"Word to PDF":["Word'den PDF'ye","Word belgelerini PDF'ye dönüştürün."],"PowerPoint to PDF":["PowerPoint'ten PDF'ye","Sunumları PDF'ye dönüştürün."],"Excel to PDF":["Excel'den PDF'ye","Excel tablolarını PDF'ye dönüştürün."],"Edit PDF":["PDF Düzenle","PDF dosyalarındaki metni ve içeriği düzenleyin."],"PDF to JPG":["PDF'den JPG'ye","PDF'nin her sayfasını yüksek kaliteli JPG görseline dönüştürün."],"JPG to PDF":["JPG'den PDF'ye","Görselleri PDF dosyalarına dönüştürün."],"Sign PDF":["PDF İmzala","PDF'ye imzanızı ekleyin."],"Watermark PDF":["PDF Filigranı","PDF sayfalarına filigran ekleyin."],"Rotate PDF":["PDF Döndür","PDF sayfalarını saniyeler içinde döndürün."],"HTML to PDF":["HTML'den PDF'ye","Web sayfalarını ve HTML'yi PDF'ye dönüştürün."],"Unlock PDF":["PDF Kilidini Aç","PDF kısıtlamalarını kaldırın."],"Protect PDF":["PDF Koru","PDF belgelerinizi koruyun."],"Organize PDF":["PDF Düzenle","PDF sayfalarını yeniden sıralayın veya kaldırın."],"PDF to PDF/A":["PDF'den PDF/A'ya","Belgeleri PDF/A biçimine dönüştürün."],"Repair PDF":["PDF Onar","Hasarlı PDF belgelerini onarmayı deneyin."],"Add Page Numbers":["Sayfa Numaraları Ekle","PDF'nize sayfa numaraları ekleyin."],"OCR PDF":["PDF OCR","Taranmış PDF sayfalarındaki metni tanıyın."],"Compare PDF":["PDF Karşılaştır","İki PDF belgesini karşılaştırın."],"Redact PDF":["PDF Bilgilerini Gizle","PDF'deki hassas bilgileri gizleyin."],"Crop PDF":["PDF Kırp","PDF sayfalarının kenar boşluklarını kırpın."],"Resize PDF":["PDF Boyutunu Değiştir","PDF sayfalarının boyutunu değiştirin."],"Remove Pages":["Sayfaları Kaldır","PDF'den istenmeyen sayfaları silin."],"Extract Pages":["Sayfaları Çıkar","PDF'den seçili sayfaları çıkarın."],"Flatten PDF":["PDF'yi Düzleştir","PDF sayfalarını sabit görsellere dönüştürün."],"Extract Images":["Görselleri Çıkar","PDF içine gömülü görselleri çıkarın."],"Edit Metadata":["Meta Verileri Düzenle","PDF başlığını ve belge ayrıntılarını düzenleyin."]},"Українська":{"Merge PDF":["Об’єднати PDF","Об’єднайте кілька PDF-файлів в один."],"Split PDF":["Розділити PDF","Розділіть сторінки на окремі файли."],"Compress PDF":["Стиснути PDF","Легко зменште розмір PDF-файлу."],"PDF to Word":["PDF у Word","Перетворіть PDF-документи на Word."],"PDF to PowerPoint":["PDF у PowerPoint","Перетворіть сторінки PDF на слайди."],"PDF to Excel":["PDF в Excel","Витягніть таблиці з PDF в Excel."],"Word to PDF":["Word у PDF","Перетворіть документи Word на PDF."],"PowerPoint to PDF":["PowerPoint у PDF","Перетворіть презентації на PDF."],"Excel to PDF":["Excel у PDF","Перетворіть таблиці Excel на PDF."],"Edit PDF":["Редагувати PDF","Редагуйте текст і вміст PDF-файлів."],"PDF to JPG":["PDF у JPG","Перетворіть кожну сторінку PDF на зображення."],"JPG to PDF":["JPG у PDF","Перетворіть зображення на PDF-файли."],"Sign PDF":["Підписати PDF","Додайте свій підпис до PDF."],"Watermark PDF":["Водяний знак PDF","Додайте водяний знак на сторінки PDF."],"Rotate PDF":["Повернути PDF","Повертайте сторінки PDF за лічені секунди."],"HTML to PDF":["HTML у PDF","Перетворіть вебсторінки та HTML на PDF."],"Unlock PDF":["Розблокувати PDF","Зніміть обмеження PDF."],"Protect PDF":["Захистити PDF","Захистіть свої PDF-документи."],"Organize PDF":["Упорядкувати PDF","Змініть порядок сторінок PDF або видаліть їх."],"PDF to PDF/A":["PDF у PDF/A","Перетворіть документи у формат PDF/A."],"Repair PDF":["Відновити PDF","Спробуйте відновити пошкоджені PDF-документи."],"Add Page Numbers":["Додати номери сторінок","Додайте номери сторінок до PDF."],"OCR PDF":["OCR PDF","Розпізнайте текст у відсканованих PDF-файлах."],"Compare PDF":["Порівняти PDF","Порівняйте два PDF-документи."],"Redact PDF":["Приховати дані в PDF","Приховайте конфіденційну інформацію в PDF."],"Crop PDF":["Обрізати PDF","Обріжте поля сторінок PDF."],"Resize PDF":["Змінити розмір PDF","Змініть розмір сторінок PDF."],"Remove Pages":["Видалити сторінки","Видаліть непотрібні сторінки з PDF."],"Extract Pages":["Витягти сторінки","Витягніть вибрані сторінки з PDF."],"Flatten PDF":["Звести PDF","Перетворіть сторінки PDF на незмінні зображення."],"Extract Images":["Витягти зображення","Витягніть зображення, вбудовані в PDF."],"Edit Metadata":["Редагувати метадані","Відредагуйте назву PDF і відомості про документ."]},"Tiếng Việt":{"Merge PDF":["Gộp PDF","Gộp nhiều tệp PDF thành một tệp."],"Split PDF":["Tách PDF","Tách các trang thành những tệp riêng biệt."],"Compress PDF":["Nén PDF","Dễ dàng giảm dung lượng tệp PDF."],"PDF to Word":["PDF sang Word","Chuyển tài liệu PDF sang Word."],"PDF to PowerPoint":["PDF sang PowerPoint","Chuyển trang PDF thành trang trình chiếu."],"PDF to Excel":["PDF sang Excel","Trích xuất bảng PDF sang Excel."],"Word to PDF":["Word sang PDF","Chuyển tài liệu Word sang PDF."],"PowerPoint to PDF":["PowerPoint sang PDF","Chuyển bản trình bày sang PDF."],"Excel to PDF":["Excel sang PDF","Chuyển bảng tính Excel sang PDF."],"Edit PDF":["Chỉnh sửa PDF","Chỉnh sửa văn bản và nội dung trong tệp PDF."],"PDF to JPG":["PDF sang JPG","Chuyển từng trang PDF thành hình ảnh."],"JPG to PDF":["JPG sang PDF","Chuyển hình ảnh thành tệp PDF."],"Sign PDF":["Ký PDF","Thêm chữ ký của bạn vào PDF."],"Watermark PDF":["Hình mờ PDF","Thêm hình mờ vào các trang PDF."],"Rotate PDF":["Xoay PDF","Xoay trang PDF chỉ trong vài giây."],"HTML to PDF":["HTML sang PDF","Chuyển trang web và HTML sang PDF."],"Unlock PDF":["Mở khóa PDF","Gỡ bỏ các hạn chế của PDF."],"Protect PDF":["Bảo vệ PDF","Bảo vệ tài liệu PDF của bạn."],"Organize PDF":["Sắp xếp PDF","Sắp xếp lại hoặc xóa các trang PDF."],"PDF to PDF/A":["PDF sang PDF/A","Chuyển tài liệu sang định dạng PDF/A."],"Repair PDF":["Sửa PDF","Thử sửa các tài liệu PDF bị hỏng."],"Add Page Numbers":["Thêm số trang","Thêm số trang vào PDF."],"OCR PDF":["OCR PDF","Nhận dạng văn bản trong các trang PDF đã quét."],"Compare PDF":["So sánh PDF","So sánh hai tài liệu PDF."],"Redact PDF":["Che thông tin PDF","Che thông tin nhạy cảm trong PDF."],"Crop PDF":["Cắt PDF","Cắt lề trang PDF."],"Resize PDF":["Đổi kích thước PDF","Thay đổi kích thước trang PDF."],"Remove Pages":["Xóa trang","Xóa các trang không cần thiết khỏi PDF."],"Extract Pages":["Trích xuất trang","Trích xuất các trang đã chọn từ PDF."],"Flatten PDF":["Làm phẳng PDF","Chuyển trang PDF thành hình ảnh cố định."],"Extract Images":["Trích xuất hình ảnh","Trích xuất hình ảnh được nhúng trong PDF."],"Edit Metadata":["Chỉnh sửa siêu dữ liệu","Chỉnh sửa tiêu đề PDF và thông tin tài liệu."]},"Kiswahili":{"Merge PDF":["Unganisha PDF","Unganisha faili nyingi za PDF kuwa faili moja."],"Split PDF":["Gawanya PDF","Gawanya kurasa katika faili tofauti."],"Compress PDF":["Finya PDF","Punguza ukubwa wa faili ya PDF kwa urahisi."],"PDF to Word":["PDF hadi Word","Badilisha hati za PDF kuwa Word."],"PDF to PowerPoint":["PDF hadi PowerPoint","Badilisha kurasa za PDF kuwa slaidi."],"PDF to Excel":["PDF hadi Excel","Toa majedwali ya PDF kwenda Excel."],"Word to PDF":["Word hadi PDF","Badilisha hati za Word kuwa PDF."],"PowerPoint to PDF":["PowerPoint hadi PDF","Badilisha mawasilisho kuwa PDF."],"Excel to PDF":["Excel hadi PDF","Badilisha lahajedwali za Excel kuwa PDF."],"Edit PDF":["Hariri PDF","Hariri maandishi na maudhui katika faili za PDF."],"PDF to JPG":["PDF hadi JPG","Badilisha kila ukurasa wa PDF kuwa picha."],"JPG to PDF":["JPG hadi PDF","Badilisha picha kuwa faili za PDF."],"Sign PDF":["Saini PDF","Ongeza sahihi yako kwenye PDF."],"Watermark PDF":["Alama ya Maji ya PDF","Ongeza alama ya maji kwenye kurasa za PDF."],"Rotate PDF":["Zungusha PDF","Zungusha kurasa za PDF kwa sekunde chache."],"HTML to PDF":["HTML hadi PDF","Badilisha kurasa za wavuti na HTML kuwa PDF."],"Unlock PDF":["Fungua PDF","Ondoa vizuizi vya PDF."],"Protect PDF":["Linda PDF","Linda hati zako za PDF."],"Organize PDF":["Panga PDF","Panga upya au ondoa kurasa za PDF."],"PDF to PDF/A":["PDF hadi PDF/A","Badilisha hati kuwa umbizo la PDF/A."],"Repair PDF":["Rekebisha PDF","Jaribu kurekebisha hati za PDF zilizoharibika."],"Add Page Numbers":["Ongeza Nambari za Kurasa","Ongeza nambari za kurasa kwenye PDF."],"OCR PDF":["OCR ya PDF","Tambua maandishi katika kurasa za PDF zilizochanganuliwa."],"Compare PDF":["Linganisha PDF","Linganisha hati mbili za PDF."],"Redact PDF":["Ficha Taarifa za PDF","Ficha taarifa nyeti katika PDF."],"Crop PDF":["Punguza PDF","Punguza kingo za kurasa za PDF."],"Resize PDF":["Badilisha Ukubwa wa PDF","Badilisha ukubwa wa kurasa za PDF."],"Remove Pages":["Ondoa Kurasa","Futa kurasa zisizohitajika kutoka PDF."],"Extract Pages":["Toa Kurasa","Toa kurasa zilizochaguliwa kutoka PDF."],"Flatten PDF":["Sawazisha PDF","Badilisha kurasa za PDF kuwa picha zisizobadilika."],"Extract Images":["Toa Picha","Toa picha zilizopachikwa kwenye PDF."],"Edit Metadata":["Hariri Metadata","Hariri kichwa cha PDF na maelezo ya hati."]}} );

  // Full 32-tool catalog translations. Keep names and descriptions paired
  // with the canonical tools array so every locale stays in the same order.
  const additionalToolCatalogTranslations = {
    "Español": {
      names: ["Combinar PDF","Dividir PDF","Comprimir PDF","PDF a Word","PDF a PowerPoint","PDF a Excel","Word a PDF","PowerPoint a PDF","Excel a PDF","Editar PDF","PDF a JPG","JPG a PDF","Firmar PDF","Añadir marca de agua","Girar PDF","HTML a PDF","Desbloquear PDF","Proteger PDF","Organizar PDF","PDF a PDF/A","Reparar PDF","Añadir números de página","OCR de PDF","Comparar PDF","Redactar PDF","Recortar PDF","Cambiar tamaño del PDF","Eliminar páginas","Extraer páginas","Aplanar PDF","Extraer imágenes","Editar metadatos"],
      descriptions: ["Combina varios archivos PDF en uno.","Separa las páginas en archivos individuales.","Reduce fácilmente el tamaño del archivo PDF.","Convierte documentos PDF a Word.","Convierte páginas PDF en diapositivas.","Extrae tablas de PDF a Excel.","Convierte documentos Word a PDF.","Convierte presentaciones a PDF.","Convierte hojas de cálculo de Excel a PDF.","Edita el texto y el contenido de archivos PDF.","Convierte páginas PDF en imágenes.","Convierte imágenes en archivos PDF.","Añade tu firma a un PDF.","Añade una marca de agua a las páginas PDF.","Gira páginas PDF en segundos.","Convierte páginas web y HTML a PDF.","Elimina las restricciones del PDF.","Protege tus documentos PDF.","Reordena o elimina páginas PDF.","Convierte documentos al formato PDF/A.","Intenta reparar documentos PDF dañados.","Añade números de página a tu PDF.","Reconoce texto en archivos PDF escaneados.","Compara dos documentos PDF.","Oculta información confidencial en un PDF.","Recorta los márgenes de las páginas PDF.","Cambia el tamaño de las páginas PDF.","Elimina las páginas que no necesitas.","Extrae las páginas seleccionadas de un PDF.","Convierte las páginas PDF en imágenes fijas.","Extrae las imágenes incrustadas en un PDF.","Edita el título y los datos del documento PDF."]
    },
    "Français": {
      names: ["Fusionner des PDF","Diviser un PDF","Compresser un PDF","PDF vers Word","PDF vers PowerPoint","PDF vers Excel","Word vers PDF","PowerPoint vers PDF","Excel vers PDF","Modifier un PDF","PDF en JPG","JPG en PDF","Signer un PDF","Ajouter un filigrane","Faire pivoter un PDF","HTML en PDF","Déverrouiller un PDF","Protéger un PDF","Organiser un PDF","PDF vers PDF/A","Réparer un PDF","Ajouter des numéros de page","OCR PDF","Comparer des PDF","Caviarder un PDF","Rogner un PDF","Redimensionner un PDF","Supprimer des pages","Extraire des pages","Aplatir un PDF","Extraire des images","Modifier les métadonnées"],
      descriptions: ["Fusionnez plusieurs fichiers PDF en un seul.","Séparez les pages en fichiers individuels.","Réduisez facilement la taille du fichier PDF.","Convertissez des documents PDF en Word.","Convertissez des pages PDF en diapositives.","Extrayez les tableaux PDF vers Excel.","Convertissez des documents Word en PDF.","Convertissez des présentations en PDF.","Convertissez des feuilles Excel en PDF.","Modifiez le texte et le contenu des fichiers PDF.","Convertissez les pages PDF en images.","Convertissez des images en fichiers PDF.","Ajoutez votre signature à un PDF.","Ajoutez un filigrane aux pages PDF.","Faites pivoter les pages PDF en quelques secondes.","Convertissez des pages Web et du HTML en PDF.","Supprimez les restrictions d’un PDF.","Protégez vos documents PDF.","Réorganisez ou supprimez des pages PDF.","Convertissez des documents au format PDF/A.","Essayez de réparer des documents PDF endommagés.","Ajoutez des numéros de page à votre PDF.","Reconnaissez le texte des fichiers PDF numérisés.","Comparez deux documents PDF.","Masquez définitivement les informations sensibles d’un PDF.","Recadrez les marges des pages PDF.","Modifiez le format des pages PDF.","Supprimez les pages inutiles.","Extrayez les pages sélectionnées d’un PDF.","Convertissez les pages PDF en images aplaties.","Extrayez les images intégrées dans un PDF.","Modifiez le titre et les informations du document PDF."]
    },
    "Deutsch": {
      names: ["PDFs zusammenführen","PDF teilen","PDF komprimieren","PDF zu Word","PDF zu PowerPoint","PDF zu Excel","Word zu PDF","PowerPoint zu PDF","Excel zu PDF","PDF bearbeiten","PDF zu JPG","JPG zu PDF","PDF signieren","Wasserzeichen hinzufügen","PDF drehen","HTML zu PDF","PDF entsperren","PDF schützen","PDF organisieren","PDF zu PDF/A","PDF reparieren","Seitenzahlen hinzufügen","PDF-OCR","PDF vergleichen","PDF schwärzen","PDF zuschneiden","PDF-Seitengröße ändern","Seiten entfernen","Seiten extrahieren","PDF reduzieren","Bilder extrahieren","Metadaten bearbeiten"],
      descriptions: ["Führe mehrere PDF-Dateien zu einer zusammen.","Teile die Seiten in einzelne Dateien auf.","Verringere die Größe der PDF-Datei.","Wandle PDF-Dokumente in Word um.","Wandle PDF-Seiten in Folien um.","Extrahiere PDF-Tabellen nach Excel.","Wandle Word-Dokumente in PDF um.","Wandle Präsentationen in PDF um.","Wandle Excel-Tabellen in PDF um.","Bearbeite Text und Inhalte in PDF-Dateien.","Wandle PDF-Seiten in Bilder um.","Wandle Bilder in PDF-Dateien um.","Füge einem PDF deine Unterschrift hinzu.","Füge PDF-Seiten ein Wasserzeichen hinzu.","Drehe PDF-Seiten in Sekunden.","Wandle Webseiten und HTML in PDF um.","Entferne Einschränkungen einer PDF-Datei.","Schütze deine PDF-Dokumente.","Sortiere oder entferne PDF-Seiten.","Wandle Dokumente in das PDF/A-Format um.","Versuche, beschädigte PDF-Dokumente zu reparieren.","Füge deiner PDF Seitenzahlen hinzu.","Erkenne Text in gescannten PDF-Dateien.","Vergleiche zwei PDF-Dokumente.","Mache vertrauliche Informationen in einer PDF unkenntlich.","Schneide die Ränder von PDF-Seiten zu.","Ändere die Größe von PDF-Seiten.","Entferne unerwünschte Seiten.","Extrahiere ausgewählte Seiten aus einer PDF.","Wandle PDF-Seiten in feste Bilder um.","Extrahiere eingebettete Bilder aus einer PDF.","Bearbeite Titel und Dokumentdetails einer PDF."]
    },
    "Italiano": {
      names: ["Unisci PDF","Dividi PDF","Comprimi PDF","Da PDF a Word","Da PDF a PowerPoint","Da PDF a Excel","Da Word a PDF","Da PowerPoint a PDF","Da Excel a PDF","Modifica PDF","Da PDF a JPG","Da JPG a PDF","Firma PDF","Aggiungi filigrana","Ruota PDF","Da HTML a PDF","Sblocca PDF","Proteggi PDF","Organizza PDF","Da PDF a PDF/A","Ripara PDF","Aggiungi numeri di pagina","OCR PDF","Confronta PDF","Oscura PDF","Ritaglia PDF","Ridimensiona PDF","Rimuovi pagine","Estrai pagine","Appiattisci PDF","Estrai immagini","Modifica metadati"],
      descriptions: ["Unisci più file PDF in un unico documento.","Separa le pagine in file singoli.","Riduci facilmente le dimensioni del file PDF.","Converti documenti PDF in Word.","Converti le pagine PDF in diapositive.","Estrai le tabelle PDF in Excel.","Converti documenti Word in PDF.","Converti presentazioni in PDF.","Converti fogli Excel in PDF.","Modifica il testo e il contenuto dei file PDF.","Converti le pagine PDF in immagini.","Converti le immagini in file PDF.","Aggiungi la tua firma a un PDF.","Aggiungi una filigrana alle pagine PDF.","Ruota le pagine PDF in pochi secondi.","Converti pagine web e HTML in PDF.","Rimuovi le restrizioni dal PDF.","Proteggi i tuoi documenti PDF.","Riordina o rimuovi le pagine PDF.","Converti i documenti nel formato PDF/A.","Prova a riparare documenti PDF danneggiati.","Aggiungi numeri di pagina al PDF.","Riconosci il testo nei file PDF scansionati.","Confronta due documenti PDF.","Oscura le informazioni sensibili in un PDF.","Ritaglia i margini delle pagine PDF.","Modifica le dimensioni delle pagine PDF.","Rimuovi le pagine indesiderate.","Estrai le pagine selezionate da un PDF.","Converti le pagine PDF in immagini fisse.","Estrai le immagini incorporate in un PDF.","Modifica il titolo e i dettagli del documento PDF."]
    },
    "Português": {
      names: ["Mesclar PDF","Dividir PDF","Comprimir PDF","PDF para Word","PDF para PowerPoint","PDF para Excel","Word para PDF","PowerPoint para PDF","Excel para PDF","Editar PDF","PDF para JPG","JPG para PDF","Assinar PDF","Adicionar marca-d'água","Girar PDF","HTML para PDF","Desbloquear PDF","Proteger PDF","Organizar PDF","PDF para PDF/A","Reparar PDF","Adicionar números de página","OCR de PDF","Comparar PDFs","Ocultar dados no PDF","Recortar PDF","Redimensionar PDF","Remover páginas","Extrair páginas","Achatar PDF","Extrair imagens","Editar metadados"],
      descriptions: ["Una vários arquivos PDF em um só.","Separe as páginas em arquivos individuais.","Reduza facilmente o tamanho do arquivo PDF.","Converta documentos PDF para Word.","Converta páginas PDF em slides.","Extraia tabelas de PDF para o Excel.","Converta documentos Word em PDF.","Converta apresentações em PDF.","Converta planilhas do Excel em PDF.","Edite o texto e o conteúdo de arquivos PDF.","Converta páginas PDF em imagens.","Converta imagens em arquivos PDF.","Adicione sua assinatura a um PDF.","Adicione uma marca-d'água às páginas PDF.","Gire páginas PDF em segundos.","Converta páginas da web e HTML em PDF.","Remova as restrições do PDF.","Proteja seus documentos PDF.","Reordene ou remova páginas do PDF.","Converta documentos para o formato PDF/A.","Tente reparar documentos PDF danificados.","Adicione números de página ao PDF.","Reconheça textos em arquivos PDF digitalizados.","Compare dois documentos PDF.","Oculte informações confidenciais em um PDF.","Recorte as margens das páginas PDF.","Altere o tamanho das páginas PDF.","Remova páginas indesejadas.","Extraia páginas selecionadas de um PDF.","Converta páginas PDF em imagens fixas.","Extraia imagens incorporadas em um PDF.","Edite o título e os detalhes do documento PDF."]
    },
    "日本語": {
      names: ["PDFを結合","PDFを分割","PDFを圧縮","PDFからWord","PDFからPowerPoint","PDFからExcel","WordからPDF","PowerPointからPDF","ExcelからPDF","PDFを編集","PDFからJPG","JPGからPDF","PDFに署名","透かしを追加","PDFを回転","HTMLからPDF","PDFのロックを解除","PDFを保護","PDFを整理","PDFからPDF/A","PDFを修復","ページ番号を追加","PDFのOCR","PDFを比較","PDFの機密情報を墨消し","PDFをトリミング","PDFページサイズを変更","ページを削除","ページを抽出","PDFをフラット化","画像を抽出","メタデータを編集"],
      descriptions: ["複数のPDFファイルを1つに結合します。","ページを個別のファイルに分割します。","PDFファイルのサイズを簡単に縮小します。","PDF文書をWordに変換します。","PDFページをスライドに変換します。","PDFの表をExcelに抽出します。","Word文書をPDFに変換します。","プレゼンテーションをPDFに変換します。","ExcelのスプレッドシートをPDFに変換します。","PDFファイルのテキストと内容を編集します。","PDFページを画像に変換します。","画像をPDFファイルに変換します。","PDFに署名を追加します。","PDFページに透かしを追加します。","PDFページをすばやく回転します。","WebページやHTMLをPDFに変換します。","PDFの制限を解除します。","PDF文書を保護します。","PDFページの順序を変更または削除します。","文書をPDF/A形式に変換します。","破損したPDF文書の修復を試みます。","PDFにページ番号を追加します。","スキャンされたPDFファイル内の文字を認識します。","2つのPDF文書を比較します。","PDF内の機密情報を墨消しします。","PDFページの余白を切り取ります。","PDFページのサイズを変更します。","不要なページを削除します。","PDFから選択したページを抽出します。","PDFページを固定画像に変換します。","PDFに埋め込まれた画像を抽出します。","PDFのタイトルと文書情報を編集します。"]
    },
    "Русский": {
      names: ["Объединить PDF","Разделить PDF","Сжать PDF","PDF в Word","PDF в PowerPoint","PDF в Excel","Word в PDF","PowerPoint в PDF","Excel в PDF","Редактировать PDF","PDF в JPG","JPG в PDF","Подписать PDF","Добавить водяной знак","Повернуть PDF","HTML в PDF","Разблокировать PDF","Защитить PDF","Упорядочить PDF","PDF в PDF/A","Восстановить PDF","Добавить номера страниц","Распознавание текста PDF","Сравнить PDF","Скрыть данные в PDF","Обрезать PDF","Изменить размер PDF","Удалить страницы","Извлечь страницы","Свести PDF","Извлечь изображения","Изменить метаданные"],
      descriptions: ["Объедините несколько PDF-файлов в один.","Разделите страницы на отдельные файлы.","Легко уменьшите размер PDF-файла.","Преобразуйте PDF-документы в Word.","Преобразуйте страницы PDF в слайды.","Извлеките таблицы из PDF в Excel.","Преобразуйте документы Word в PDF.","Преобразуйте презентации в PDF.","Преобразуйте таблицы Excel в PDF.","Редактируйте текст и содержимое PDF-файлов.","Преобразуйте страницы PDF в изображения.","Преобразуйте изображения в PDF-файлы.","Добавьте подпись в PDF.","Добавьте водяной знак на страницы PDF.","Поворачивайте страницы PDF за секунды.","Преобразуйте веб-страницы и HTML в PDF.","Снимите ограничения PDF.","Защитите свои PDF-документы.","Меняйте порядок страниц PDF или удаляйте их.","Преобразуйте документы в формат PDF/A.","Попробуйте восстановить повреждённые PDF-документы.","Добавьте номера страниц в PDF.","Распознавайте текст в отсканированных PDF-файлах.","Сравните два PDF-документа.","Скройте конфиденциальную информацию в PDF.","Обрежьте поля страниц PDF.","Измените размер страниц PDF.","Удалите ненужные страницы.","Извлеките выбранные страницы из PDF.","Преобразуйте страницы PDF в неподвижные изображения.","Извлеките изображения, встроенные в PDF.","Измените название и сведения о PDF-документе."]
    },
    "한국어": {
      names: ["PDF 병합","PDF 분할","PDF 압축","PDF를 Word로","PDF를 PowerPoint로","PDF를 Excel로","Word를 PDF로","PowerPoint를 PDF로","Excel을 PDF로","PDF 편집","PDF를 JPG로","JPG를 PDF로","PDF 서명","워터마크 추가","PDF 회전","HTML을 PDF로","PDF 잠금 해제","PDF 보호","PDF 정리","PDF를 PDF/A로","PDF 복구","페이지 번호 추가","PDF OCR","PDF 비교","PDF 민감 정보 가리기","PDF 자르기","PDF 페이지 크기 변경","페이지 삭제","페이지 추출","PDF 평탄화","이미지 추출","메타데이터 편집"],
      descriptions: ["여러 PDF 파일을 하나로 합칩니다.","페이지를 개별 파일로 분리합니다.","PDF 파일 크기를 쉽게 줄입니다.","PDF 문서를 Word로 변환합니다.","PDF 페이지를 슬라이드로 변환합니다.","PDF 표를 Excel로 추출합니다.","Word 문서를 PDF로 변환합니다.","프레젠테이션을 PDF로 변환합니다.","Excel 스프레드시트를 PDF로 변환합니다.","PDF 파일의 텍스트와 내용을 편집합니다.","PDF 페이지를 이미지로 변환합니다.","이미지를 PDF 파일로 변환합니다.","PDF에 서명을 추가합니다.","PDF 페이지에 워터마크를 추가합니다.","PDF 페이지를 빠르게 회전합니다.","웹 페이지와 HTML을 PDF로 변환합니다.","PDF 제한을 해제합니다.","PDF 문서를 보호합니다.","PDF 페이지 순서를 바꾸거나 삭제합니다.","문서를 PDF/A 형식으로 변환합니다.","손상된 PDF 문서를 복구해 봅니다.","PDF에 페이지 번호를 추가합니다.","스캔한 PDF 파일의 텍스트를 인식합니다.","두 PDF 문서를 비교합니다.","PDF의 민감한 정보를 가립니다.","PDF 페이지 여백을 자릅니다.","PDF 페이지 크기를 변경합니다.","원하지 않는 페이지를 삭제합니다.","PDF에서 선택한 페이지를 추출합니다.","PDF 페이지를 고정 이미지로 변환합니다.","PDF에 포함된 이미지를 추출합니다.","PDF 제목과 문서 정보를 편집합니다."]
    },
    "中文 (简体)": {
      names: ["合并 PDF","拆分 PDF","压缩 PDF","PDF 转 Word","PDF 转 PowerPoint","PDF 转 Excel","Word 转 PDF","PowerPoint 转 PDF","Excel 转 PDF","编辑 PDF","PDF 转 JPG","JPG 转 PDF","签署 PDF","添加水印","旋转 PDF","HTML 转 PDF","解锁 PDF","保护 PDF","整理 PDF","PDF 转 PDF/A","修复 PDF","添加页码","PDF 文字识别","比较 PDF","涂黑 PDF 信息","裁剪 PDF","调整 PDF 页面尺寸","删除页面","提取页面","PDF 扁平化","提取图片","编辑元数据"],
      descriptions: ["将多个 PDF 文件合并为一个文件。","将页面拆分为独立文件。","轻松减小 PDF 文件大小。","将 PDF 文档转换为 Word。","将 PDF 页面转换为幻灯片。","将 PDF 表格提取到 Excel。","将 Word 文档转换为 PDF。","将演示文稿转换为 PDF。","将 Excel 电子表格转换为 PDF。","编辑 PDF 文件中的文本和内容。","将 PDF 页面转换为图片。","将图片转换为 PDF 文件。","为 PDF 添加签名。","为 PDF 页面添加水印。","快速旋转 PDF 页面。","将网页和 HTML 转换为 PDF。","移除 PDF 的限制。","保护你的 PDF 文档。","重新排列或删除 PDF 页面。","将文档转换为 PDF/A 格式。","尝试修复损坏的 PDF 文档。","为 PDF 添加页码。","识别扫描版 PDF 文件中的文字。","比较两个 PDF 文档。","涂黑 PDF 中的敏感信息。","裁剪 PDF 页面边缘。","调整 PDF 页面的尺寸。","删除不需要的页面。","提取 PDF 中选定的页面。","将 PDF 页面转换为固定图片。","提取 PDF 中嵌入的图片。","编辑 PDF 标题和文档信息。"]
    },
    "中文 (繁體)": {
      names: ["合併 PDF","分割 PDF","壓縮 PDF","PDF 轉 Word","PDF 轉 PowerPoint","PDF 轉 Excel","Word 轉 PDF","PowerPoint 轉 PDF","Excel 轉 PDF","編輯 PDF","PDF 轉 JPG","JPG 轉 PDF","簽署 PDF","新增浮水印","旋轉 PDF","HTML 轉 PDF","解除 PDF 鎖定","保護 PDF","整理 PDF","PDF 轉 PDF/A","修復 PDF","新增頁碼","PDF 文字辨識","比較 PDF","遮蔽 PDF 資訊","裁切 PDF","調整 PDF 頁面尺寸","刪除頁面","擷取頁面","PDF 扁平化","擷取圖片","編輯中繼資料"],
      descriptions: ["將多個 PDF 檔案合併為一個檔案。","將頁面分割成個別檔案。","輕鬆縮小 PDF 檔案大小。","將 PDF 文件轉換為 Word。","將 PDF 頁面轉換為投影片。","將 PDF 表格擷取至 Excel。","將 Word 文件轉換為 PDF。","將簡報轉換為 PDF。","將 Excel 試算表轉換為 PDF。","編輯 PDF 檔案中的文字與內容。","將 PDF 頁面轉換為圖片。","將圖片轉換為 PDF 檔案。","在 PDF 中加入簽名。","在 PDF 頁面新增浮水印。","快速旋轉 PDF 頁面。","將網頁和 HTML 轉換為 PDF。","移除 PDF 的限制。","保護你的 PDF 文件。","重新排列或刪除 PDF 頁面。","將文件轉換為 PDF/A 格式。","嘗試修復損毀的 PDF 文件。","為 PDF 新增頁碼。","辨識掃描 PDF 檔案中的文字。","比較兩份 PDF 文件。","遮蔽 PDF 中的機密資訊。","裁切 PDF 頁面的邊界。","調整 PDF 頁面的尺寸。","刪除不需要的頁面。","擷取 PDF 中選取的頁面。","將 PDF 頁面轉換為固定圖片。","擷取 PDF 中嵌入的圖片。","編輯 PDF 標題與文件資訊。"]
    },
    "Български": {
      names: ["Обединяване на PDF","Разделяне на PDF","Компресиране на PDF","PDF към Word","PDF към PowerPoint","PDF към Excel","Word към PDF","PowerPoint към PDF","Excel към PDF","Редактиране на PDF","PDF към JPG","JPG към PDF","Подписване на PDF","Добавяне на воден знак","Завъртане на PDF","HTML към PDF","Отключване на PDF","Защита на PDF","Подреждане на PDF","PDF към PDF/A","Поправка на PDF","Добавяне на номера на страници","OCR на PDF","Сравняване на PDF","Скриване на данни в PDF","Изрязване на PDF","Промяна на размера на PDF","Премахване на страници","Извличане на страници","Сплескване на PDF","Извличане на изображения","Редактиране на метаданни"],
      descriptions: ["Обединете няколко PDF файла в един.","Разделете страниците в отделни файлове.","Намалете лесно размера на PDF файла.","Преобразувайте PDF документи в Word.","Преобразувайте PDF страници в слайдове.","Извлечете PDF таблици в Excel.","Преобразувайте Word документи в PDF.","Преобразувайте презентации в PDF.","Преобразувайте Excel таблици в PDF.","Редактирайте текста и съдържанието на PDF файлове.","Преобразувайте PDF страници в изображения.","Преобразувайте изображения в PDF файлове.","Добавете подпис към PDF.","Добавете воден знак към PDF страниците.","Завъртайте PDF страници за секунди.","Преобразувайте уеб страници и HTML в PDF.","Премахнете ограниченията на PDF.","Защитете своите PDF документи.","Пренареждайте или премахвайте PDF страници.","Преобразувайте документи във формат PDF/A.","Опитайте да поправите повредени PDF документи.","Добавете номера на страници към PDF.","Разпознавайте текст в сканирани PDF файлове.","Сравнете два PDF документа.","Скрийте чувствителна информация в PDF.","Изрежете полетата на PDF страниците.","Променете размера на PDF страниците.","Премахнете ненужните страници.","Извлечете избрани страници от PDF.","Преобразувайте PDF страниците в неподвижни изображения.","Извлечете вградените изображения от PDF.","Редактирайте заглавието и данните на PDF документа."]
    },
    "Català": {
      names: ["Combina PDF","Divideix PDF","Comprimeix PDF","PDF a Word","PDF a PowerPoint","PDF a Excel","Word a PDF","PowerPoint a PDF","Excel a PDF","Edita PDF","PDF a JPG","JPG a PDF","Signa PDF","Afegeix una marca d’aigua","Gira PDF","HTML a PDF","Desbloqueja PDF","Protegeix PDF","Organitza PDF","PDF a PDF/A","Repara PDF","Afegeix números de pàgina","OCR de PDF","Compara PDF","Oculta dades del PDF","Retalla PDF","Canvia la mida del PDF","Elimina pàgines","Extreu pàgines","Aplana PDF","Extreu imatges","Edita les metadades"],
      descriptions: ["Combina diversos fitxers PDF en un de sol.","Separa les pàgines en fitxers individuals.","Redueix fàcilment la mida del fitxer PDF.","Converteix documents PDF a Word.","Converteix pàgines PDF en diapositives.","Extreu taules PDF a Excel.","Converteix documents Word a PDF.","Converteix presentacions a PDF.","Converteix fulls de càlcul d’Excel a PDF.","Edita el text i el contingut dels fitxers PDF.","Converteix pàgines PDF en imatges.","Converteix imatges en fitxers PDF.","Afegeix la teva signatura a un PDF.","Afegeix una marca d’aigua a les pàgines PDF.","Gira pàgines PDF en segons.","Converteix pàgines web i HTML a PDF.","Elimina les restriccions del PDF.","Protegeix els teus documents PDF.","Reordena o elimina pàgines PDF.","Converteix documents al format PDF/A.","Intenta reparar documents PDF malmesos.","Afegeix números de pàgina al PDF.","Reconeix el text dels fitxers PDF escanejats.","Compara dos documents PDF.","Oculta informació confidencial d’un PDF.","Retalla els marges de les pàgines PDF.","Canvia la mida de les pàgines PDF.","Elimina les pàgines que no necessites.","Extreu les pàgines seleccionades d’un PDF.","Converteix les pàgines PDF en imatges fixes.","Extreu les imatges incrustades en un PDF.","Edita el títol i les dades del document PDF."]
    },
    "Nederlands": {
      names: ["PDF's samenvoegen","PDF splitsen","PDF comprimeren","PDF naar Word","PDF naar PowerPoint","PDF naar Excel","Word naar PDF","PowerPoint naar PDF","Excel naar PDF","PDF bewerken","PDF naar JPG","JPG naar PDF","PDF ondertekenen","Watermerk toevoegen","PDF draaien","HTML naar PDF","PDF ontgrendelen","PDF beveiligen","PDF ordenen","PDF naar PDF/A","PDF repareren","Paginanummers toevoegen","PDF OCR","PDF vergelijken","PDF-gegevens afschermen","PDF bijsnijden","PDF-paginaformaat wijzigen","Pagina's verwijderen","Pagina's extraheren","PDF afvlakken","Afbeeldingen extraheren","Metadata bewerken"],
      descriptions: ["Voeg meerdere PDF-bestanden samen tot één bestand.","Splits pagina's op in afzonderlijke bestanden.","Verklein eenvoudig de grootte van een PDF-bestand.","Zet PDF-documenten om naar Word.","Zet PDF-pagina's om in dia's.","Extraheer PDF-tabellen naar Excel.","Zet Word-documenten om naar PDF.","Zet presentaties om naar PDF.","Zet Excel-spreadsheets om naar PDF.","Bewerk tekst en inhoud in PDF-bestanden.","Zet PDF-pagina's om in afbeeldingen.","Zet afbeeldingen om in PDF-bestanden.","Voeg je handtekening toe aan een PDF.","Voeg een watermerk toe aan PDF-pagina's.","Draai PDF-pagina's in enkele seconden.","Zet webpagina's en HTML om naar PDF.","Verwijder beperkingen van je PDF.","Beveilig je PDF-documenten.","Wijzig de volgorde of verwijder PDF-pagina's.","Zet documenten om naar PDF/A-formaat.","Probeer beschadigde PDF-documenten te herstellen.","Voeg paginanummers toe aan je PDF.","Herken tekst in gescande PDF-bestanden.","Vergelijk twee PDF-documenten.","Maak gevoelige informatie in een PDF onleesbaar.","Snijd de marges van PDF-pagina's bij.","Wijzig het formaat van PDF-pagina's.","Verwijder ongewenste pagina's.","Extraheer geselecteerde pagina's uit een PDF.","Zet PDF-pagina's om in vaste afbeeldingen.","Extraheer ingesloten afbeeldingen uit een PDF.","Bewerk de titel en documentgegevens van een PDF."]
    },
    "Ελληνικά": {
      names: ["Συγχώνευση PDF","Διαχωρισμός PDF","Συμπίεση PDF","PDF σε Word","PDF σε PowerPoint","PDF σε Excel","Word σε PDF","PowerPoint σε PDF","Excel σε PDF","Επεξεργασία PDF","PDF σε JPG","JPG σε PDF","Υπογραφή PDF","Προσθήκη υδατογραφήματος","Περιστροφή PDF","HTML σε PDF","Ξεκλείδωμα PDF","Προστασία PDF","Οργάνωση PDF","PDF σε PDF/A","Επιδιόρθωση PDF","Προσθήκη αριθμών σελίδων","OCR PDF","Σύγκριση PDF","Απόκρυψη δεδομένων PDF","Περικοπή PDF","Αλλαγή μεγέθους PDF","Αφαίρεση σελίδων","Εξαγωγή σελίδων","Ισοπέδωση PDF","Εξαγωγή εικόνων","Επεξεργασία μεταδεδομένων"],
      descriptions: ["Συγχωνεύστε πολλά αρχεία PDF σε ένα.","Χωρίστε τις σελίδες σε ξεχωριστά αρχεία.","Μειώστε εύκολα το μέγεθος του αρχείου PDF.","Μετατρέψτε έγγραφα PDF σε Word.","Μετατρέψτε σελίδες PDF σε διαφάνειες.","Εξαγάγετε πίνακες PDF στο Excel.","Μετατρέψτε έγγραφα Word σε PDF.","Μετατρέψτε παρουσιάσεις σε PDF.","Μετατρέψτε υπολογιστικά φύλλα Excel σε PDF.","Επεξεργαστείτε κείμενο και περιεχόμενο αρχείων PDF.","Μετατρέψτε σελίδες PDF σε εικόνες.","Μετατρέψτε εικόνες σε αρχεία PDF.","Προσθέστε την υπογραφή σας σε ένα PDF.","Προσθέστε υδατογράφημα στις σελίδες PDF.","Περιστρέψτε σελίδες PDF σε δευτερόλεπτα.","Μετατρέψτε ιστοσελίδες και HTML σε PDF.","Καταργήστε τους περιορισμούς του PDF.","Προστατέψτε τα έγγραφα PDF σας.","Αναδιατάξτε ή αφαιρέστε σελίδες PDF.","Μετατρέψτε έγγραφα σε μορφή PDF/A.","Δοκιμάστε να επιδιορθώσετε κατεστραμμένα έγγραφα PDF.","Προσθέστε αριθμούς σελίδων στο PDF.","Αναγνωρίστε κείμενο σε σαρωμένα αρχεία PDF.","Συγκρίνετε δύο έγγραφα PDF.","Αποκρύψτε ευαίσθητες πληροφορίες σε PDF.","Περικόψτε τα περιθώρια των σελίδων PDF.","Αλλάξτε το μέγεθος των σελίδων PDF.","Αφαιρέστε ανεπιθύμητες σελίδες.","Εξαγάγετε επιλεγμένες σελίδες από PDF.","Μετατρέψτε τις σελίδες PDF σε σταθερές εικόνες.","Εξαγάγετε ενσωματωμένες εικόνες από PDF.","Επεξεργαστείτε τον τίτλο και τα στοιχεία του εγγράφου PDF."]
    },
    "हिन्दी": {
      names: ["PDF जोड़ें","PDF बाँटें","PDF संपीड़ित करें","PDF से Word","PDF से PowerPoint","PDF से Excel","Word से PDF","PowerPoint से PDF","Excel से PDF","PDF संपादित करें","PDF से JPG","JPG से PDF","PDF पर हस्ताक्षर करें","वॉटरमार्क जोड़ें","PDF घुमाएँ","HTML से PDF","PDF अनलॉक करें","PDF सुरक्षित करें","PDF व्यवस्थित करें","PDF से PDF/A","PDF सुधारें","पेज नंबर जोड़ें","PDF OCR","PDF की तुलना करें","PDF में जानकारी छिपाएँ","PDF क्रॉप करें","PDF पेज का आकार बदलें","पेज हटाएँ","पेज निकालें","PDF फ़्लैटन करें","इमेज निकालें","मेटाडेटा संपादित करें"],
      descriptions: ["कई PDF फ़ाइलों को एक फ़ाइल में जोड़ें।","पेजों को अलग-अलग फ़ाइलों में बाँटें।","PDF फ़ाइल का आकार आसानी से कम करें।","PDF दस्तावेज़ों को Word में बदलें।","PDF पेजों को स्लाइड में बदलें।","PDF तालिकाओं को Excel में निकालें।","Word दस्तावेज़ों को PDF में बदलें।","प्रेज़ेंटेशन को PDF में बदलें।","Excel स्प्रेडशीट को PDF में बदलें।","PDF फ़ाइलों का टेक्स्ट और सामग्री संपादित करें।","PDF पेजों को इमेज में बदलें।","इमेज को PDF फ़ाइलों में बदलें।","PDF में अपना हस्ताक्षर जोड़ें।","PDF पेजों पर वॉटरमार्क जोड़ें।","PDF पेजों को कुछ ही सेकंड में घुमाएँ।","वेब पेज और HTML को PDF में बदलें।","PDF से प्रतिबंध हटाएँ।","अपने PDF दस्तावेज़ सुरक्षित करें।","PDF पेजों का क्रम बदलें या उन्हें हटाएँ।","दस्तावेज़ों को PDF/A फ़ॉर्मेट में बदलें।","क्षतिग्रस्त PDF दस्तावेज़ों को सुधारने का प्रयास करें।","PDF में पेज नंबर जोड़ें।","स्कैन की गई PDF फ़ाइलों में टेक्स्ट पहचानें।","दो PDF दस्तावेज़ों की तुलना करें।","PDF में संवेदनशील जानकारी छिपाएँ।","PDF पेजों के किनारे काटें।","PDF पेजों का आकार बदलें।","अनचाहे पेज हटाएँ।","PDF से चुने गए पेज निकालें।","PDF पेजों को स्थिर इमेज में बदलें।","PDF में एम्बेड की गई इमेज निकालें।","PDF का शीर्षक और दस्तावेज़ विवरण संपादित करें।"]
    },
    "Bahasa Indonesia": {
      names: ["Gabungkan PDF","Pisahkan PDF","Kompres PDF","PDF ke Word","PDF ke PowerPoint","PDF ke Excel","Word ke PDF","PowerPoint ke PDF","Excel ke PDF","Edit PDF","PDF ke JPG","JPG ke PDF","Tanda Tangani PDF","Tambahkan Tanda Air","Putar PDF","HTML ke PDF","Buka Kunci PDF","Lindungi PDF","Atur PDF","PDF ke PDF/A","Perbaiki PDF","Tambahkan Nomor Halaman","OCR PDF","Bandingkan PDF","Samarkan Data PDF","Pangkas PDF","Ubah Ukuran Halaman PDF","Hapus Halaman","Ekstrak Halaman","Ratakan PDF","Ekstrak Gambar","Edit Metadata"],
      descriptions: ["Gabungkan beberapa file PDF menjadi satu.","Pisahkan halaman menjadi file terpisah.","Kurangi ukuran file PDF dengan mudah.","Ubah dokumen PDF menjadi Word.","Ubah halaman PDF menjadi slide.","Ekstrak tabel PDF ke Excel.","Ubah dokumen Word menjadi PDF.","Ubah presentasi menjadi PDF.","Ubah spreadsheet Excel menjadi PDF.","Edit teks dan konten dalam file PDF.","Ubah halaman PDF menjadi gambar.","Ubah gambar menjadi file PDF.","Tambahkan tanda tangan Anda ke PDF.","Tambahkan tanda air pada halaman PDF.","Putar halaman PDF dalam hitungan detik.","Ubah halaman web dan HTML menjadi PDF.","Hapus pembatasan pada PDF.","Lindungi dokumen PDF Anda.","Atur ulang atau hapus halaman PDF.","Ubah dokumen ke format PDF/A.","Coba perbaiki dokumen PDF yang rusak.","Tambahkan nomor halaman ke PDF Anda.","Kenali teks di dalam file PDF hasil pemindaian.","Bandingkan dua dokumen PDF.","Sembunyikan informasi sensitif dalam PDF.","Pangkas margin halaman PDF.","Ubah ukuran halaman PDF.","Hapus halaman yang tidak diinginkan.","Ekstrak halaman yang dipilih dari PDF.","Ubah halaman PDF menjadi gambar tetap.","Ekstrak gambar yang disematkan dalam PDF.","Edit judul dan detail dokumen PDF."]
    },
    "Bahasa Melayu": {
      names: ["Gabungkan PDF","Bahagikan PDF","Mampatkan PDF","PDF kepada Word","PDF kepada PowerPoint","PDF kepada Excel","Word kepada PDF","PowerPoint kepada PDF","Excel kepada PDF","Edit PDF","PDF kepada JPG","JPG kepada PDF","Tandatangan PDF","Tambah tera air","Putarkan PDF","HTML kepada PDF","Buka Kunci PDF","Lindungi PDF","Susun PDF","PDF kepada PDF/A","Baiki PDF","Tambah nombor halaman","OCR PDF","Bandingkan PDF","Sembunyikan Maklumat PDF","Pangkas PDF","Ubah saiz halaman PDF","Buang halaman","Ekstrak halaman","Ratakan PDF","Ekstrak imej","Edit metadata"],
      descriptions: ["Gabungkan beberapa fail PDF menjadi satu.","Pisahkan halaman kepada fail berasingan.","Kurangkan saiz fail PDF dengan mudah.","Tukarkan dokumen PDF kepada Word.","Tukarkan halaman PDF kepada slaid.","Ekstrak jadual PDF ke Excel.","Tukarkan dokumen Word kepada PDF.","Tukarkan pembentangan kepada PDF.","Tukarkan hamparan Excel kepada PDF.","Edit teks dan kandungan dalam fail PDF.","Tukarkan halaman PDF kepada imej.","Tukarkan imej kepada fail PDF.","Tambahkan tandatangan anda pada PDF.","Tambahkan tera air pada halaman PDF.","Putarkan halaman PDF dalam beberapa saat.","Tukarkan halaman web dan HTML kepada PDF.","Buang sekatan pada PDF.","Lindungi dokumen PDF anda.","Susun semula atau buang halaman PDF.","Tukarkan dokumen kepada format PDF/A.","Cuba baiki dokumen PDF yang rosak.","Tambahkan nombor halaman pada PDF.","Kenal pasti teks dalam fail PDF yang diimbas.","Bandingkan dua dokumen PDF.","Sembunyikan maklumat sensitif dalam PDF.","Pangkas jidar halaman PDF.","Ubah saiz halaman PDF.","Buang halaman yang tidak diperlukan.","Ekstrak halaman yang dipilih daripada PDF.","Tukarkan halaman PDF kepada imej tetap.","Ekstrak imej yang terbenam dalam PDF.","Edit tajuk dan butiran dokumen PDF."]
    },
    "Polski": {
      names: ["Połącz pliki PDF","Podziel PDF","Kompresuj PDF","PDF do Word","PDF do PowerPoint","PDF do Excel","Word do PDF","PowerPoint do PDF","Excel do PDF","Edytuj PDF","PDF do JPG","JPG do PDF","Podpisz PDF","Dodaj znak wodny","Obróć PDF","HTML do PDF","Odblokuj PDF","Chroń PDF","Uporządkuj PDF","PDF do PDF/A","Napraw PDF","Dodaj numery stron","OCR PDF","Porównaj PDF","Ukryj dane w PDF","Przytnij PDF","Zmień rozmiar stron PDF","Usuń strony","Wyodrębnij strony","Spłaszcz PDF","Wyodrębnij obrazy","Edytuj metadane"],
      descriptions: ["Połącz kilka plików PDF w jeden.","Podziel strony na osobne pliki.","Łatwo zmniejsz rozmiar pliku PDF.","Konwertuj dokumenty PDF do Worda.","Konwertuj strony PDF na slajdy.","Wyodrębnij tabele z PDF do Excela.","Konwertuj dokumenty Word do PDF.","Konwertuj prezentacje do PDF.","Konwertuj arkusze Excel do PDF.","Edytuj tekst i zawartość plików PDF.","Konwertuj strony PDF na obrazy.","Konwertuj obrazy na pliki PDF.","Dodaj swój podpis do pliku PDF.","Dodaj znak wodny do stron PDF.","Obracaj strony PDF w kilka sekund.","Konwertuj strony internetowe i HTML do PDF.","Usuń ograniczenia pliku PDF.","Chroń swoje dokumenty PDF.","Zmieniaj kolejność lub usuwaj strony PDF.","Konwertuj dokumenty do formatu PDF/A.","Spróbuj naprawić uszkodzone dokumenty PDF.","Dodaj numery stron do pliku PDF.","Rozpoznawaj tekst w zeskanowanych plikach PDF.","Porównaj dwa dokumenty PDF.","Ukryj poufne informacje w pliku PDF.","Przytnij marginesy stron PDF.","Zmień rozmiar stron PDF.","Usuń niepotrzebne strony.","Wyodrębnij wybrane strony z pliku PDF.","Przekształć strony PDF w nieruchome obrazy.","Wyodrębnij obrazy osadzone w pliku PDF.","Edytuj tytuł i szczegóły dokumentu PDF."]
    },
    "Svenska": {
      names: ["Slå ihop PDF","Dela PDF","Komprimera PDF","PDF till Word","PDF till PowerPoint","PDF till Excel","Word till PDF","PowerPoint till PDF","Excel till PDF","Redigera PDF","PDF till JPG","JPG till PDF","Signera PDF","Lägg till vattenstämpel","Rotera PDF","HTML till PDF","Lås upp PDF","Skydda PDF","Ordna PDF","PDF till PDF/A","Reparera PDF","Lägg till sidnummer","PDF-OCR","Jämför PDF","Dölj PDF-information","Beskär PDF","Ändra storlek på PDF-sidor","Ta bort sidor","Extrahera sidor","Platta till PDF","Extrahera bilder","Redigera metadata"],
      descriptions: ["Slå ihop flera PDF-filer till en enda fil.","Dela upp sidorna i separata filer.","Minska enkelt PDF-filens storlek.","Konvertera PDF-dokument till Word.","Konvertera PDF-sidor till bilder.","Extrahera PDF-tabeller till Excel.","Konvertera Word-dokument till PDF.","Konvertera presentationer till PDF.","Konvertera Excel-kalkylblad till PDF.","Redigera text och innehåll i PDF-filer.","Konvertera PDF-sidor till bilder.","Konvertera bilder till PDF-filer.","Lägg till din signatur i en PDF.","Lägg till en vattenstämpel på PDF-sidor.","Rotera PDF-sidor på några sekunder.","Konvertera webbsidor och HTML till PDF.","Ta bort begränsningar från PDF-filen.","Skydda dina PDF-dokument.","Ändra ordning på eller ta bort PDF-sidor.","Konvertera dokument till PDF/A-format.","Försök reparera skadade PDF-dokument.","Lägg till sidnummer i din PDF.","Känn igen text i skannade PDF-filer.","Jämför två PDF-dokument.","Dölj känslig information i en PDF.","Beskär marginalerna på PDF-sidor.","Ändra storlek på PDF-sidor.","Ta bort oönskade sidor.","Extrahera valda sidor från en PDF.","Omvandla PDF-sidor till fasta bilder.","Extrahera inbäddade bilder från en PDF.","Redigera PDF-dokumentets titel och uppgifter."]
    },
    "ภาษาไทย": {
      names: ["รวม PDF","แยกไฟล์ PDF","บีบอัด PDF","PDF เป็น Word","PDF เป็น PowerPoint","PDF เป็น Excel","Word เป็น PDF","PowerPoint เป็น PDF","Excel เป็น PDF","แก้ไข PDF","PDF เป็น JPG","JPG เป็น PDF","ลงนาม PDF","เพิ่มลายน้ำ","หมุน PDF","HTML เป็น PDF","ปลดล็อก PDF","ป้องกัน PDF","จัดเรียง PDF","PDF เป็น PDF/A","ซ่อมแซม PDF","เพิ่มเลขหน้า","OCR PDF","เปรียบเทียบ PDF","ซ่อนข้อมูลใน PDF","ครอบตัด PDF","ปรับขนาดหน้า PDF","ลบหน้า","แยกหน้า","ทำ PDF ให้แบน","แยกรูปภาพ","แก้ไขข้อมูลเมตา"],
      descriptions: ["รวมไฟล์ PDF หลายไฟล์เป็นไฟล์เดียว","แยกหน้าออกเป็นไฟล์แยกกัน","ลดขนาดไฟล์ PDF ได้อย่างง่ายดาย","แปลงเอกสาร PDF เป็น Word","แปลงหน้า PDF เป็นสไลด์","แยกตารางจาก PDF ไปยัง Excel","แปลงเอกสาร Word เป็น PDF","แปลงงานนำเสนอเป็น PDF","แปลงสเปรดชีต Excel เป็น PDF","แก้ไขข้อความและเนื้อหาในไฟล์ PDF","แปลงหน้า PDF เป็นรูปภาพ","แปลงรูปภาพเป็นไฟล์ PDF","เพิ่มลายเซ็นของคุณลงใน PDF","เพิ่มลายน้ำบนหน้า PDF","หมุนหน้า PDF ได้ในไม่กี่วินาที","แปลงเว็บเพจและ HTML เป็น PDF","ยกเลิกข้อจำกัดของ PDF","ปกป้องเอกสาร PDF ของคุณ","จัดเรียงหรือลบหน้า PDF","แปลงเอกสารเป็นรูปแบบ PDF/A","ลองซ่อมแซมเอกสาร PDF ที่เสียหาย","เพิ่มเลขหน้าลงใน PDF","รู้จำข้อความในไฟล์ PDF ที่สแกนไว้","เปรียบเทียบเอกสาร PDF สองไฟล์","ซ่อนข้อมูลที่ละเอียดอ่อนใน PDF","ครอบตัดขอบหน้าของ PDF","เปลี่ยนขนาดหน้าของ PDF","ลบหน้าที่ไม่ต้องการ","แยกหน้าที่เลือกจาก PDF","แปลงหน้า PDF เป็นภาพแบบคงที่","แยกรูปภาพที่ฝังอยู่ใน PDF","แก้ไขชื่อเรื่องและรายละเอียดเอกสาร PDF"]
    },
    "Türkçe": {
      names: ["PDF'leri Birleştir","PDF'yi Böl","PDF'yi Sıkıştır","PDF'den Word'e","PDF'den PowerPoint'e","PDF'den Excel'e","Word'den PDF'ye","PowerPoint'ten PDF'ye","Excel'den PDF'ye","PDF'yi Düzenle","PDF'den JPG'ye","JPG'den PDF'ye","PDF'yi İmzala","Filigran Ekle","PDF'yi Döndür","HTML'den PDF'ye","PDF Kilidini Aç","PDF'yi Koru","PDF'yi Düzenle","PDF'den PDF/A'ya","PDF'yi Onar","Sayfa Numaraları Ekle","PDF OCR","PDF'leri Karşılaştır","PDF'deki Bilgileri Gizle","PDF'yi Kırp","PDF Sayfa Boyutunu Değiştir","Sayfaları Sil","Sayfaları Çıkar","PDF'yi Düzleştir","Görselleri Çıkar","Meta Verileri Düzenle"],
      descriptions: ["Birden fazla PDF dosyasını tek dosyada birleştirin.","Sayfaları ayrı dosyalara ayırın.","PDF dosyasının boyutunu kolayca küçültün.","PDF belgelerini Word'e dönüştürün.","PDF sayfalarını slaytlara dönüştürün.","PDF tablolarını Excel'e aktarın.","Word belgelerini PDF'ye dönüştürün.","Sunumları PDF'ye dönüştürün.","Excel tablolarını PDF'ye dönüştürün.","PDF dosyalarındaki metni ve içeriği düzenleyin.","PDF sayfalarını görsellere dönüştürün.","Görselleri PDF dosyalarına dönüştürün.","PDF'ye imzanızı ekleyin.","PDF sayfalarına filigran ekleyin.","PDF sayfalarını saniyeler içinde döndürün.","Web sayfalarını ve HTML'yi PDF'ye dönüştürün.","PDF kısıtlamalarını kaldırın.","PDF belgelerinizi koruyun.","PDF sayfalarını yeniden sıralayın veya kaldırın.","Belgeleri PDF/A biçimine dönüştürün.","Hasarlı PDF belgelerini onarmayı deneyin.","PDF'nize sayfa numaraları ekleyin.","Taranmış PDF dosyalarındaki metni tanıyın.","İki PDF belgesini karşılaştırın.","PDF'deki hassas bilgileri gizleyin.","PDF sayfalarının kenar boşluklarını kırpın.","PDF sayfalarının boyutunu değiştirin.","İstenmeyen sayfaları kaldırın.","PDF'den seçilen sayfaları çıkarın.","PDF sayfalarını sabit görsellere dönüştürün.","PDF'ye gömülü görselleri çıkarın.","PDF başlığını ve belge ayrıntılarını düzenleyin."]
    },
    "Українська": {
      names: ["Об’єднати PDF","Розділити PDF","Стиснути PDF","PDF у Word","PDF у PowerPoint","PDF в Excel","Word у PDF","PowerPoint у PDF","Excel у PDF","Редагувати PDF","PDF у JPG","JPG у PDF","Підписати PDF","Додати водяний знак","Повернути PDF","HTML у PDF","Розблокувати PDF","Захистити PDF","Упорядкувати PDF","PDF у PDF/A","Відновити PDF","Додати номери сторінок","OCR PDF","Порівняти PDF","Приховати дані в PDF","Обрізати PDF","Змінити розмір сторінок PDF","Видалити сторінки","Вилучити сторінки","Звести PDF","Вилучити зображення","Редагувати метадані"],
      descriptions: ["Об’єднайте кілька PDF-файлів в один.","Розділіть сторінки на окремі файли.","Легко зменште розмір PDF-файлу.","Перетворіть PDF-документи на Word.","Перетворіть сторінки PDF на слайди.","Витягніть таблиці з PDF в Excel.","Перетворіть документи Word на PDF.","Перетворіть презентації на PDF.","Перетворіть таблиці Excel на PDF.","Редагуйте текст і вміст PDF-файлів.","Перетворіть сторінки PDF на зображення.","Перетворіть зображення на PDF-файли.","Додайте свій підпис до PDF.","Додайте водяний знак на сторінки PDF.","Повертайте сторінки PDF за лічені секунди.","Перетворіть вебсторінки та HTML на PDF.","Зніміть обмеження з PDF.","Захистіть свої PDF-документи.","Змініть порядок сторінок PDF або видаліть їх.","Перетворіть документи у формат PDF/A.","Спробуйте відновити пошкоджені PDF-документи.","Додайте номери сторінок до PDF.","Розпізнайте текст у сканованих PDF-файлах.","Порівняйте два PDF-документи.","Приховайте конфіденційну інформацію в PDF.","Обріжте поля сторінок PDF.","Змініть розмір сторінок PDF.","Видаліть непотрібні сторінки.","Вилучіть вибрані сторінки з PDF.","Перетворіть сторінки PDF на нерухомі зображення.","Вилучіть зображення, вбудовані в PDF.","Відредагуйте назву та відомості PDF-документа."]
    },
    "Tiếng Việt": {
      names: ["Gộp PDF","Tách PDF","Nén PDF","PDF sang Word","PDF sang PowerPoint","PDF sang Excel","Word sang PDF","PowerPoint sang PDF","Excel sang PDF","Chỉnh sửa PDF","PDF sang JPG","JPG sang PDF","Ký PDF","Thêm hình mờ","Xoay PDF","HTML sang PDF","Mở khóa PDF","Bảo vệ PDF","Sắp xếp PDF","PDF sang PDF/A","Sửa PDF","Thêm số trang","OCR PDF","So sánh PDF","Che thông tin PDF","Cắt PDF","Thay đổi kích thước trang PDF","Xóa trang","Trích xuất trang","Làm phẳng PDF","Trích xuất hình ảnh","Chỉnh sửa siêu dữ liệu"],
      descriptions: ["Gộp nhiều tệp PDF thành một tệp.","Tách các trang thành những tệp riêng biệt.","Dễ dàng giảm dung lượng tệp PDF.","Chuyển tài liệu PDF sang Word.","Chuyển các trang PDF thành trang trình chiếu.","Trích xuất bảng trong PDF sang Excel.","Chuyển tài liệu Word sang PDF.","Chuyển bản trình chiếu sang PDF.","Chuyển bảng tính Excel sang PDF.","Chỉnh sửa văn bản và nội dung trong tệp PDF.","Chuyển các trang PDF thành hình ảnh.","Chuyển hình ảnh thành tệp PDF.","Thêm chữ ký của bạn vào PDF.","Thêm hình mờ vào các trang PDF.","Xoay trang PDF chỉ trong vài giây.","Chuyển trang web và HTML sang PDF.","Gỡ bỏ các hạn chế của PDF.","Bảo vệ tài liệu PDF của bạn.","Sắp xếp lại hoặc xóa các trang PDF.","Chuyển tài liệu sang định dạng PDF/A.","Thử khôi phục tài liệu PDF bị hỏng.","Thêm số trang vào PDF.","Nhận dạng văn bản trong các tệp PDF đã quét.","So sánh hai tài liệu PDF.","Che thông tin nhạy cảm trong PDF.","Cắt lề trang PDF.","Thay đổi kích thước trang PDF.","Xóa những trang không cần thiết.","Trích xuất các trang đã chọn từ PDF.","Chuyển các trang PDF thành hình ảnh cố định.","Trích xuất hình ảnh được nhúng trong PDF.","Chỉnh sửa tiêu đề và thông tin tài liệu PDF."]
    },
    "Kiswahili": {
      names: ["Unganisha PDF","Gawanya PDF","Finya PDF","PDF kwenda Word","PDF kwenda PowerPoint","PDF kwenda Excel","Word kwenda PDF","PowerPoint kwenda PDF","Excel kwenda PDF","Hariri PDF","PDF kwenda JPG","JPG kwenda PDF","Saini PDF","Ongeza Alama ya Maji","Zungusha PDF","HTML kwenda PDF","Fungua PDF","Linda PDF","Panga PDF","PDF kwenda PDF/A","Rekebisha PDF","Ongeza Nambari za Kurasa","OCR ya PDF","Linganisha PDF","Ficha Taarifa za PDF","Punguza PDF","Badilisha Ukubwa wa Kurasa za PDF","Ondoa Kurasa","Toa Kurasa","Sawazisha PDF","Toa Picha","Hariri Metadata"],
      descriptions: ["Unganisha faili nyingi za PDF kuwa faili moja.","Gawanya kurasa katika faili tofauti.","Punguza ukubwa wa faili ya PDF kwa urahisi.","Badilisha hati za PDF kuwa Word.","Badilisha kurasa za PDF kuwa slaidi.","Toa majedwali ya PDF kwenda Excel.","Badilisha hati za Word kuwa PDF.","Badilisha mawasilisho kuwa PDF.","Badilisha lahajedwali za Excel kuwa PDF.","Hariri maandishi na maudhui katika faili za PDF.","Badilisha kurasa za PDF kuwa picha.","Badilisha picha kuwa faili za PDF.","Ongeza sahihi yako kwenye PDF.","Ongeza alama ya maji kwenye kurasa za PDF.","Zungusha kurasa za PDF kwa sekunde chache.","Badilisha kurasa za wavuti na HTML kuwa PDF.","Ondoa vizuizi vya PDF.","Linda hati zako za PDF.","Panga upya au ondoa kurasa za PDF.","Badilisha hati kuwa umbizo la PDF/A.","Jaribu kurekebisha hati za PDF zilizoharibika.","Ongeza nambari za kurasa kwenye PDF.","Tambua maandishi ndani ya faili za PDF zilizochanganuliwa.","Linganisha hati mbili za PDF.","Ficha taarifa nyeti katika PDF.","Punguza pambizo za kurasa za PDF.","Badilisha ukubwa wa kurasa za PDF.","Ondoa kurasa zisizohitajika.","Toa kurasa zilizochaguliwa kutoka PDF.","Badilisha kurasa za PDF kuwa picha zisizobadilika.","Toa picha zilizopachikwa kwenye PDF.","Hariri kichwa na maelezo ya hati ya PDF."]
    }
  };
  Object.entries(additionalToolCatalogTranslations).forEach(([language, catalog]) => {
    if (catalog.names.length !== tools.length || catalog.descriptions.length !== tools.length) {
      throw new Error("Invalid PDF tool translation count for " + language);
    }
    toolCatalogTranslations[language] = Object.fromEntries(tools.map((tool, index) => [
      tool.name,
      [catalog.names[index], catalog.descriptions[index]]
    ]));
  });

  const getToolText = (tool, field) => {
    const pair = toolCatalogTranslations[selectedLanguage]?.[tool.name];
    return pair ? pair[field === "name" ? 0 : 1] : (translations[selectedLanguage]?.[tool[field]] || tool[field]);
  };
  const toolCategoryTranslations = {"Español":{"All":"Todas","Workflows":"Flujos de trabajo","Organize PDF":"Organizar PDF","Optimize PDF":"Optimizar PDF","Convert PDF":"Convertir PDF","Edit PDF":"Editar PDF","PDF Security":"Seguridad PDF","PDF Intelligence":"Inteligencia PDF"},"Français":{"All":"Tous","Workflows":"Flux de travail","Organize PDF":"Organiser le PDF","Optimize PDF":"Optimiser le PDF","Convert PDF":"Convertir le PDF","Edit PDF":"Modifier le PDF","PDF Security":"Sécurité PDF","PDF Intelligence":"Intelligence PDF"},"Deutsch":{"All":"Alle","Workflows":"Arbeitsabläufe","Organize PDF":"PDF organisieren","Optimize PDF":"PDF optimieren","Convert PDF":"PDF konvertieren","Edit PDF":"PDF bearbeiten","PDF Security":"PDF-Sicherheit","PDF Intelligence":"PDF-Intelligenz"},"Italiano":{"All":"Tutti","Workflows":"Flussi di lavoro","Organize PDF":"Organizza PDF","Optimize PDF":"Ottimizza PDF","Convert PDF":"Converti PDF","Edit PDF":"Modifica PDF","PDF Security":"Sicurezza PDF","PDF Intelligence":"Intelligenza PDF"},"Português":{"All":"Todos","Workflows":"Fluxos de trabalho","Organize PDF":"Organizar PDF","Optimize PDF":"Otimizar PDF","Convert PDF":"Converter PDF","Edit PDF":"Editar PDF","PDF Security":"Segurança de PDF","PDF Intelligence":"Inteligência PDF"},"日本語":{"All":"すべて","Workflows":"ワークフロー","Organize PDF":"PDFを整理","Optimize PDF":"PDFを最適化","Convert PDF":"PDFを変換","Edit PDF":"PDFを編集","PDF Security":"PDFのセキュリティ","PDF Intelligence":"PDFインテリジェンス"},"Русский":{"All":"Все","Workflows":"Рабочие процессы","Organize PDF":"Упорядочить PDF","Optimize PDF":"Оптимизировать PDF","Convert PDF":"Конвертировать PDF","Edit PDF":"Редактировать PDF","PDF Security":"Безопасность PDF","PDF Intelligence":"Инструменты PDF"},"한국어":{"All":"전체","Workflows":"워크플로","Organize PDF":"PDF 정리","Optimize PDF":"PDF 최적화","Convert PDF":"PDF 변환","Edit PDF":"PDF 편집","PDF Security":"PDF 보안","PDF Intelligence":"PDF 인텔리전스"},"中文 (简体)":{"All":"全部","Workflows":"工作流程","Organize PDF":"整理 PDF","Optimize PDF":"优化 PDF","Convert PDF":"转换 PDF","Edit PDF":"编辑 PDF","PDF Security":"PDF 安全","PDF Intelligence":"PDF 智能处理"},"中文 (繁體)":{"All":"全部","Workflows":"工作流程","Organize PDF":"整理 PDF","Optimize PDF":"最佳化 PDF","Convert PDF":"轉換 PDF","Edit PDF":"編輯 PDF","PDF Security":"PDF 安全","PDF Intelligence":"PDF 智慧處理"},"العربية":{"All":"الكل","Workflows":"سير العمل","Organize PDF":"تنظيم PDF","Optimize PDF":"تحسين PDF","Convert PDF":"تحويل PDF","Edit PDF":"تحرير PDF","PDF Security":"أمان PDF","PDF Intelligence":"ذكاء PDF"},"Български":{"All":"Всички","Workflows":"Работни процеси","Organize PDF":"Организиране на PDF","Optimize PDF":"Оптимизиране на PDF","Convert PDF":"Конвертиране на PDF","Edit PDF":"Редактиране на PDF","PDF Security":"Сигурност на PDF","PDF Intelligence":"PDF интелигентност"},"Català":{"All":"Tots","Workflows":"Fluxos de treball","Organize PDF":"Organitzar PDF","Optimize PDF":"Optimitzar PDF","Convert PDF":"Convertir PDF","Edit PDF":"Editar PDF","PDF Security":"Seguretat PDF","PDF Intelligence":"Intel·ligència PDF"},"Nederlands":{"All":"Alle","Workflows":"Workflows","Organize PDF":"PDF ordenen","Optimize PDF":"PDF optimaliseren","Convert PDF":"PDF converteren","Edit PDF":"PDF bewerken","PDF Security":"PDF-beveiliging","PDF Intelligence":"PDF-intelligentie"},"Ελληνικά":{"All":"Όλα","Workflows":"Ροές εργασίας","Organize PDF":"Οργάνωση PDF","Optimize PDF":"Βελτιστοποίηση PDF","Convert PDF":"Μετατροπή PDF","Edit PDF":"Επεξεργασία PDF","PDF Security":"Ασφάλεια PDF","PDF Intelligence":"Νοημοσύνη PDF"},"हिन्दी":{"All":"सभी","Workflows":"वर्कफ़्लो","Organize PDF":"PDF व्यवस्थित करें","Optimize PDF":"PDF अनुकूलित करें","Convert PDF":"PDF बदलें","Edit PDF":"PDF संपादित करें","PDF Security":"PDF सुरक्षा","PDF Intelligence":"PDF इंटेलिजेंस"},"Bahasa Indonesia":{"All":"Semua","Workflows":"Alur Kerja","Organize PDF":"Atur PDF","Optimize PDF":"Optimalkan PDF","Convert PDF":"Konversi PDF","Edit PDF":"Edit PDF","PDF Security":"Keamanan PDF","PDF Intelligence":"Kecerdasan PDF"},"Bahasa Melayu":{"All":"Semua","Workflows":"Aliran Kerja","Organize PDF":"Susun PDF","Optimize PDF":"Optimumkan PDF","Convert PDF":"Tukar PDF","Edit PDF":"Edit PDF","PDF Security":"Keselamatan PDF","PDF Intelligence":"Kecerdasan PDF"},"Polski":{"All":"Wszystkie","Workflows":"Przepływy pracy","Organize PDF":"Organizuj PDF","Optimize PDF":"Optymalizuj PDF","Convert PDF":"Konwertuj PDF","Edit PDF":"Edytuj PDF","PDF Security":"Bezpieczeństwo PDF","PDF Intelligence":"Inteligencja PDF"},"Svenska":{"All":"Alla","Workflows":"Arbetsflöden","Organize PDF":"Ordna PDF","Optimize PDF":"Optimera PDF","Convert PDF":"Konvertera PDF","Edit PDF":"Redigera PDF","PDF Security":"PDF-säkerhet","PDF Intelligence":"PDF-intelligens"},"ภาษาไทย":{"All":"ทั้งหมด","Workflows":"เวิร์กโฟลว์","Organize PDF":"จัดระเบียบ PDF","Optimize PDF":"ปรับแต่ง PDF","Convert PDF":"แปลง PDF","Edit PDF":"แก้ไข PDF","PDF Security":"ความปลอดภัย PDF","PDF Intelligence":"เครื่องมืออัจฉริยะ PDF"},"Türkçe":{"All":"Tümü","Workflows":"İş Akışları","Organize PDF":"PDF Düzenle","Optimize PDF":"PDF Optimize Et","Convert PDF":"PDF Dönüştür","Edit PDF":"PDF Düzenle","PDF Security":"PDF Güvenliği","PDF Intelligence":"PDF Zekâsı"},"Українська":{"All":"Усі","Workflows":"Робочі процеси","Organize PDF":"Упорядкувати PDF","Optimize PDF":"Оптимізувати PDF","Convert PDF":"Конвертувати PDF","Edit PDF":"Редагувати PDF","PDF Security":"Безпека PDF","PDF Intelligence":"Інтелект PDF"},"Tiếng Việt":{"All":"Tất cả","Workflows":"Quy trình","Organize PDF":"Sắp xếp PDF","Optimize PDF":"Tối ưu PDF","Convert PDF":"Chuyển đổi PDF","Edit PDF":"Chỉnh sửa PDF","PDF Security":"Bảo mật PDF","PDF Intelligence":"Trí tuệ PDF"},"Kiswahili":{"All":"Zote","Workflows":"Mtiririko wa Kazi","Organize PDF":"Panga PDF","Optimize PDF":"Boresha PDF","Convert PDF":"Badilisha PDF","Edit PDF":"Hariri PDF","PDF Security":"Usalama wa PDF","PDF Intelligence":"Akili ya PDF"}};
  const homepageChromeTranslations = {"Español":{"SIMPLE. FAST. SECURE.":"SIMPLE. RÁPIDO. SEGURO.","All your PDF tools.":"Todas tus herramientas PDF.","One simple place.":"Un solo lugar.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Todo lo que necesitas para editar, convertir, combinar, comprimir y proteger tus archivos PDF, de forma fácil y gratis.","Explore PDF Tools":"Explorar herramientas PDF","Simple. Secure. Free.":"Simple. Seguro. Gratis.","Easy to use":"Fácil de usar","Free tools":"Herramientas gratuitas","No complicated setup":"Sin configuración complicada","Secure Processing":"Procesamiento seguro","Fast & Easy":"Rápido y fácil","Works Everywhere":"Funciona en todas partes","WHY KIVPDF?":"¿POR QUÉ KIVPDF?","PDF work made effortless.":"Trabajar con PDF nunca fue tan fácil.","Privacy First":"Privacidad ante todo","Lightning Fast":"Velocidad excepcional","Anywhere Access":"Acceso desde cualquier lugar","Simple PDF tools for everyone.":"Herramientas PDF sencillas para todos.","ADVERTISEMENT":"PUBLICIDAD"},"Français":{"SIMPLE. FAST. SECURE.":"SIMPLE. RAPIDE. SÉCURISÉ.","All your PDF tools.":"Tous vos outils PDF.","One simple place.":"Un seul endroit.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Tout ce qu’il vous faut pour modifier, convertir, fusionner, compresser et protéger vos PDF, facilement et gratuitement.","Explore PDF Tools":"Explorer les outils PDF","Simple. Secure. Free.":"Simple. Sécurisé. Gratuit.","Easy to use":"Facile à utiliser","Free tools":"Outils gratuits","No complicated setup":"Aucune configuration compliquée","Secure Processing":"Traitement sécurisé","Fast & Easy":"Rapide et facile","Works Everywhere":"Fonctionne partout","WHY KIVPDF?":"POURQUOI KIVPDF ?","PDF work made effortless.":"Le travail PDF en toute simplicité.","Privacy First":"Confidentialité avant tout","Lightning Fast":"Ultra rapide","Anywhere Access":"Accès partout","Simple PDF tools for everyone.":"Des outils PDF simples pour tous.","ADVERTISEMENT":"PUBLICITÉ"},"Deutsch":{"SIMPLE. FAST. SECURE.":"EINFACH. SCHNELL. SICHER.","All your PDF tools.":"Alle PDF-Werkzeuge an einem Ort.","One simple place.":"Einfach an einem Ort.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Alles, was Sie zum Bearbeiten, Konvertieren, Zusammenführen, Komprimieren und Schützen Ihrer PDFs brauchen – mühelos und kostenlos.","Explore PDF Tools":"PDF-Werkzeuge entdecken","Simple. Secure. Free.":"Einfach. Sicher. Kostenlos.","Easy to use":"Einfach zu bedienen","Free tools":"Kostenlose Tools","No complicated setup":"Keine komplizierte Einrichtung","Secure Processing":"Sichere Verarbeitung","Fast & Easy":"Schnell und einfach","Works Everywhere":"Überall nutzbar","WHY KIVPDF?":"WARUM KIVPDF?","PDF work made effortless.":"PDF-Arbeit leicht gemacht.","Privacy First":"Datenschutz zuerst","Lightning Fast":"Blitzschnell","Anywhere Access":"Überall verfügbar","Simple PDF tools for everyone.":"Einfache PDF-Tools für alle.","ADVERTISEMENT":"WERBUNG"},"Italiano":{"SIMPLE. FAST. SECURE.":"SEMPLICE. VELOCE. SICURO.","All your PDF tools.":"Tutti i tuoi strumenti PDF.","One simple place.":"Un unico posto.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Tutto ciò che serve per modificare, convertire, unire, comprimere e proteggere i PDF, facilmente e gratis.","Explore PDF Tools":"Esplora gli strumenti PDF","Simple. Secure. Free.":"Semplice. Sicuro. Gratis.","Easy to use":"Facile da usare","Free tools":"Strumenti gratuiti","No complicated setup":"Nessuna configurazione complicata","Secure Processing":"Elaborazione sicura","Fast & Easy":"Veloce e facile","Works Everywhere":"Funziona ovunque","WHY KIVPDF?":"PERCHÉ KIVPDF?","PDF work made effortless.":"Lavorare con i PDF è facile.","Privacy First":"La privacy prima di tutto","Lightning Fast":"Velocissimo","Anywhere Access":"Accesso ovunque","Simple PDF tools for everyone.":"Strumenti PDF semplici per tutti.","ADVERTISEMENT":"PUBBLICITÀ"},"Português":{"SIMPLE. FAST. SECURE.":"SIMPLES. RÁPIDO. SEGURO.","All your PDF tools.":"Todas as suas ferramentas PDF.","One simple place.":"Tudo em um só lugar.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Tudo o que você precisa para editar, converter, mesclar, compactar e proteger seus PDFs — de forma fácil e gratuita.","Explore PDF Tools":"Explorar ferramentas PDF","Simple. Secure. Free.":"Simples. Seguro. Grátis.","Easy to use":"Fácil de usar","Free tools":"Ferramentas gratuitas","No complicated setup":"Sem configuração complicada","Secure Processing":"Processamento seguro","Fast & Easy":"Rápido e fácil","Works Everywhere":"Funciona em qualquer lugar","WHY KIVPDF?":"POR QUE KIVPDF?","PDF work made effortless.":"Trabalhar com PDF sem complicações.","Privacy First":"Privacidade em primeiro lugar","Lightning Fast":"Muito rápido","Anywhere Access":"Acesso em qualquer lugar","Simple PDF tools for everyone.":"Ferramentas PDF simples para todos.","ADVERTISEMENT":"PUBLICIDADE"},"日本語":{"SIMPLE. FAST. SECURE.":"シンプル。高速。安全。","All your PDF tools.":"すべてのPDFツール。","One simple place.":"ひとつの場所で。","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"PDFの編集、変換、結合、圧縮、保護に必要なすべてを、簡単かつ無料で利用できます。","Explore PDF Tools":"PDFツールを見る","Simple. Secure. Free.":"シンプル。安全。無料。","Easy to use":"簡単に使える","Free tools":"無料ツール","No complicated setup":"複雑な設定は不要","Secure Processing":"安全な処理","Fast & Easy":"高速で簡単","Works Everywhere":"どこでも利用可能","WHY KIVPDF?":"KIVPDFが選ばれる理由","PDF work made effortless.":"PDF作業をもっと簡単に。","Privacy First":"プライバシーを最優先","Lightning Fast":"超高速","Anywhere Access":"どこからでもアクセス","Simple PDF tools for everyone.":"誰でも使えるシンプルなPDFツール。","ADVERTISEMENT":"広告"},"Русский":{"SIMPLE. FAST. SECURE.":"ПРОСТО. БЫСТРО. БЕЗОПАСНО.","All your PDF tools.":"Все инструменты PDF.","One simple place.":"Всё в одном месте.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Всё необходимое для редактирования, конвертации, объединения, сжатия и защиты PDF — легко и бесплатно.","Explore PDF Tools":"Открыть инструменты PDF","Simple. Secure. Free.":"Просто. Безопасно. Бесплатно.","Easy to use":"Просто в использовании","Free tools":"Бесплатные инструменты","No complicated setup":"Без сложной настройки","Secure Processing":"Безопасная обработка","Fast & Easy":"Быстро и удобно","Works Everywhere":"Работает везде","WHY KIVPDF?":"ПОЧЕМУ KIVPDF?","PDF work made effortless.":"Работа с PDF без усилий.","Privacy First":"Конфиденциальность прежде всего","Lightning Fast":"Молниеносно","Anywhere Access":"Доступ отовсюду","Simple PDF tools for everyone.":"Простые PDF-инструменты для всех.","ADVERTISEMENT":"РЕКЛАМА"},"한국어":{"SIMPLE. FAST. SECURE.":"간편하게. 빠르게. 안전하게.","All your PDF tools.":"모든 PDF 도구를 한곳에.","One simple place.":"한곳에서 간편하게.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"PDF 편집, 변환, 병합, 압축 및 보호에 필요한 모든 기능을 쉽고 무료로 이용하세요.","Explore PDF Tools":"PDF 도구 둘러보기","Simple. Secure. Free.":"간편하게. 안전하게. 무료로.","Easy to use":"사용하기 쉬움","Free tools":"무료 도구","No complicated setup":"복잡한 설정 없음","Secure Processing":"안전한 처리","Fast & Easy":"빠르고 간편함","Works Everywhere":"어디서나 사용 가능","WHY KIVPDF?":"왜 KIVPDF인가요?","PDF work made effortless.":"간편해진 PDF 작업.","Privacy First":"개인정보 보호 우선","Lightning Fast":"초고속","Anywhere Access":"어디서나 접속","Simple PDF tools for everyone.":"모두를 위한 간편한 PDF 도구.","ADVERTISEMENT":"광고"},"中文 (简体)":{"SIMPLE. FAST. SECURE.":"简单。快速。安全。","All your PDF tools.":"你的 PDF 工具一应俱全。","One simple place.":"尽在一处。","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"轻松免费地编辑、转换、合并、压缩和保护 PDF 文件，满足你的所有需求。","Explore PDF Tools":"探索 PDF 工具","Simple. Secure. Free.":"简单。安全。免费。","Easy to use":"简单易用","Free tools":"免费工具","No complicated setup":"无需复杂设置","Secure Processing":"安全处理","Fast & Easy":"快速便捷","Works Everywhere":"随处可用","WHY KIVPDF?":"为什么选择 KIVPDF？","PDF work made effortless.":"让 PDF 处理变得轻松。","Privacy First":"隐私优先","Lightning Fast":"极速处理","Anywhere Access":"随时随地访问","Simple PDF tools for everyone.":"人人都能轻松使用的 PDF 工具。","ADVERTISEMENT":"广告"},"中文 (繁體)":{"SIMPLE. FAST. SECURE.":"簡單。快速。安全。","All your PDF tools.":"你的 PDF 工具一應俱全。","One simple place.":"盡在一處。","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"輕鬆免費地編輯、轉換、合併、壓縮及保護 PDF 檔案，滿足你的所有需求。","Explore PDF Tools":"探索 PDF 工具","Simple. Secure. Free.":"簡單。安全。免費。","Easy to use":"簡單易用","Free tools":"免費工具","No complicated setup":"無需複雜設定","Secure Processing":"安全處理","Fast & Easy":"快速方便","Works Everywhere":"隨處可用","WHY KIVPDF?":"為什麼選擇 KIVPDF？","PDF work made effortless.":"讓 PDF 處理變得輕鬆。","Privacy First":"隱私優先","Lightning Fast":"極速處理","Anywhere Access":"隨時隨地存取","Simple PDF tools for everyone.":"人人都能輕鬆使用的 PDF 工具。","ADVERTISEMENT":"廣告"},"العربية":{"SIMPLE. FAST. SECURE.":"بسيط. سريع. آمن.","All your PDF tools.":"كل أدوات PDF التي تحتاجها.","One simple place.":"كل شيء في مكان واحد.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"كل ما تحتاجه لتحرير ملفات PDF وتحويلها ودمجها وضغطها وحمايتها — بسهولة ومجاناً.","Explore PDF Tools":"استكشف أدوات PDF","Simple. Secure. Free.":"بسيط. آمن. مجاني.","Easy to use":"سهل الاستخدام","Free tools":"أدوات مجانية","No complicated setup":"دون إعدادات معقدة","Secure Processing":"معالجة آمنة","Fast & Easy":"سريع وسهل","Works Everywhere":"يعمل في كل مكان","WHY KIVPDF?":"لماذا KIVPDF؟","PDF work made effortless.":"إنجاز أعمال PDF بسهولة.","Privacy First":"الخصوصية أولاً","Lightning Fast":"سرعة فائقة","Anywhere Access":"الوصول من أي مكان","Simple PDF tools for everyone.":"أدوات PDF بسيطة للجميع.","ADVERTISEMENT":"إعلان"},"Български":{"SIMPLE. FAST. SECURE.":"ЛЕСНО. БЪРЗО. СИГУРНО.","All your PDF tools.":"Всички ваши PDF инструменти.","One simple place.":"Всичко на едно място.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Всичко необходимо за редактиране, конвертиране, обединяване, компресиране и защита на PDF файлове — лесно и безплатно.","Explore PDF Tools":"Разгледайте PDF инструментите","Simple. Secure. Free.":"Лесно. Сигурно. Безплатно.","Easy to use":"Лесни за използване","Free tools":"Безплатни инструменти","No complicated setup":"Без сложна настройка","Secure Processing":"Сигурна обработка","Fast & Easy":"Бързо и лесно","Works Everywhere":"Работи навсякъде","WHY KIVPDF?":"ЗАЩО KIVPDF?","PDF work made effortless.":"Работата с PDF е лесна.","Privacy First":"Поверителността на първо място","Lightning Fast":"Светкавично бързо","Anywhere Access":"Достъп отвсякъде","Simple PDF tools for everyone.":"Лесни PDF инструменти за всички.","ADVERTISEMENT":"РЕКЛАМА"},"Català":{"SIMPLE. FAST. SECURE.":"SIMPLE. RÀPID. SEGUR.","All your PDF tools.":"Totes les teves eines PDF.","One simple place.":"Tot en un sol lloc.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Tot el que necessites per editar, convertir, combinar, comprimir i protegir els teus PDF, fàcilment i de franc.","Explore PDF Tools":"Explora les eines PDF","Simple. Secure. Free.":"Simple. Segur. Gratuït.","Easy to use":"Fàcil d’utilitzar","Free tools":"Eines gratuïtes","No complicated setup":"Sense configuracions complicades","Secure Processing":"Processament segur","Fast & Easy":"Ràpid i fàcil","Works Everywhere":"Funciona a tot arreu","WHY KIVPDF?":"PER QUÈ KIVPDF?","PDF work made effortless.":"Treballar amb PDF sense esforç.","Privacy First":"Privacitat primer","Lightning Fast":"Molt ràpid","Anywhere Access":"Accés des de qualsevol lloc","Simple PDF tools for everyone.":"Eines PDF senzilles per a tothom.","ADVERTISEMENT":"PUBLICITAT"},"Nederlands":{"SIMPLE. FAST. SECURE.":"EENVOUDIG. SNEL. VEILIG.","All your PDF tools.":"Al je PDF-hulpmiddelen.","One simple place.":"Alles op één plek.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Alles wat je nodig hebt om PDF-bestanden te bewerken, converteren, samenvoegen, comprimeren en beveiligen — eenvoudig en gratis.","Explore PDF Tools":"Ontdek PDF-tools","Simple. Secure. Free.":"Eenvoudig. Veilig. Gratis.","Easy to use":"Gebruiksvriendelijk","Free tools":"Gratis tools","No complicated setup":"Geen ingewikkelde installatie","Secure Processing":"Veilige verwerking","Fast & Easy":"Snel en eenvoudig","Works Everywhere":"Werkt overal","WHY KIVPDF?":"WAAROM KIVPDF?","PDF work made effortless.":"PDF-werk zonder gedoe.","Privacy First":"Privacy eerst","Lightning Fast":"Razendsnel","Anywhere Access":"Overal toegang","Simple PDF tools for everyone.":"Eenvoudige PDF-tools voor iedereen.","ADVERTISEMENT":"ADVERTENTIE"},"Ελληνικά":{"SIMPLE. FAST. SECURE.":"ΑΠΛΑ. ΓΡΗΓΟΡΑ. ΑΣΦΑΛΩΣ.","All your PDF tools.":"Όλα τα εργαλεία PDF σας.","One simple place.":"Όλα σε ένα μέρος.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Όλα όσα χρειάζεστε για επεξεργασία, μετατροπή, συγχώνευση, συμπίεση και προστασία PDF — εύκολα και δωρεάν.","Explore PDF Tools":"Εξερευνήστε τα εργαλεία PDF","Simple. Secure. Free.":"Απλά. Ασφαλή. Δωρεάν.","Easy to use":"Εύκολα στη χρήση","Free tools":"Δωρεάν εργαλεία","No complicated setup":"Χωρίς περίπλοκες ρυθμίσεις","Secure Processing":"Ασφαλής επεξεργασία","Fast & Easy":"Γρήγορα και εύκολα","Works Everywhere":"Λειτουργεί παντού","WHY KIVPDF?":"ΓΙΑΤΙ KIVPDF;","PDF work made effortless.":"Εργασία με PDF χωρίς κόπο.","Privacy First":"Πρώτα η ιδιωτικότητα","Lightning Fast":"Αστραπιαία ταχύτητα","Anywhere Access":"Πρόσβαση παντού","Simple PDF tools for everyone.":"Απλά εργαλεία PDF για όλους.","ADVERTISEMENT":"ΔΙΑΦΗΜΙΣΗ"},"हिन्दी":{"SIMPLE. FAST. SECURE.":"सरल। तेज़। सुरक्षित।","All your PDF tools.":"आपके सभी PDF टूल।","One simple place.":"एक ही जगह पर।","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"PDF फ़ाइलों को संपादित, बदलने, जोड़ने, संपीड़ित करने और सुरक्षित रखने के लिए सब कुछ — आसानी से और मुफ़्त।","Explore PDF Tools":"PDF टूल देखें","Simple. Secure. Free.":"सरल। सुरक्षित। मुफ़्त।","Easy to use":"इस्तेमाल में आसान","Free tools":"मुफ़्त टूल","No complicated setup":"जटिल सेटअप नहीं","Secure Processing":"सुरक्षित प्रोसेसिंग","Fast & Easy":"तेज़ और आसान","Works Everywhere":"हर जगह काम करता है","WHY KIVPDF?":"KIVPDF क्यों?","PDF work made effortless.":"PDF का काम आसान बनाएँ।","Privacy First":"गोपनीयता सबसे पहले","Lightning Fast":"बेहद तेज़","Anywhere Access":"कहीं से भी उपयोग","Simple PDF tools for everyone.":"सभी के लिए आसान PDF टूल।","ADVERTISEMENT":"विज्ञापन"},"Bahasa Indonesia":{"SIMPLE. FAST. SECURE.":"SEDERHANA. CEPAT. AMAN.","All your PDF tools.":"Semua alat PDF Anda.","One simple place.":"Satu tempat yang praktis.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Semua yang Anda perlukan untuk mengedit, mengonversi, menggabungkan, mengompres, dan melindungi PDF — mudah dan gratis.","Explore PDF Tools":"Jelajahi Alat PDF","Simple. Secure. Free.":"Sederhana. Aman. Gratis.","Easy to use":"Mudah digunakan","Free tools":"Alat gratis","No complicated setup":"Tanpa pengaturan rumit","Secure Processing":"Pemrosesan aman","Fast & Easy":"Cepat dan mudah","Works Everywhere":"Bisa digunakan di mana saja","WHY KIVPDF?":"MENGAPA KIVPDF?","PDF work made effortless.":"Pekerjaan PDF jadi mudah.","Privacy First":"Privasi yang utama","Lightning Fast":"Sangat cepat","Anywhere Access":"Akses dari mana saja","Simple PDF tools for everyone.":"Alat PDF sederhana untuk semua orang.","ADVERTISEMENT":"IKLAN"},"Bahasa Melayu":{"SIMPLE. FAST. SECURE.":"MUDAH. PANTAS. SELAMAT.","All your PDF tools.":"Semua alat PDF anda.","One simple place.":"Semuanya di satu tempat.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Semua yang anda perlukan untuk mengedit, menukar, menggabung, memampat dan melindungi PDF — dengan mudah dan percuma.","Explore PDF Tools":"Terokai Alat PDF","Simple. Secure. Free.":"Mudah. Selamat. Percuma.","Easy to use":"Mudah digunakan","Free tools":"Alat percuma","No complicated setup":"Tanpa tetapan rumit","Secure Processing":"Pemprosesan selamat","Fast & Easy":"Pantas dan mudah","Works Everywhere":"Berfungsi di mana-mana","WHY KIVPDF?":"MENGAPA KIVPDF?","PDF work made effortless.":"Urus PDF dengan mudah.","Privacy First":"Privasi diutamakan","Lightning Fast":"Sangat pantas","Anywhere Access":"Akses dari mana-mana","Simple PDF tools for everyone.":"Alat PDF mudah untuk semua.","ADVERTISEMENT":"IKLAN"},"Polski":{"SIMPLE. FAST. SECURE.":"PROSTO. SZYBKO. BEZPIECZNIE.","All your PDF tools.":"Wszystkie narzędzia PDF.","One simple place.":"Wszystko w jednym miejscu.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Wszystko, czego potrzebujesz do edycji, konwersji, łączenia, kompresji i ochrony plików PDF — łatwo i za darmo.","Explore PDF Tools":"Poznaj narzędzia PDF","Simple. Secure. Free.":"Prosto. Bezpiecznie. Za darmo.","Easy to use":"Łatwe w użyciu","Free tools":"Darmowe narzędzia","No complicated setup":"Bez skomplikowanej konfiguracji","Secure Processing":"Bezpieczne przetwarzanie","Fast & Easy":"Szybko i łatwo","Works Everywhere":"Działa wszędzie","WHY KIVPDF?":"DLACZEGO KIVPDF?","PDF work made effortless.":"Praca z PDF bez wysiłku.","Privacy First":"Prywatność przede wszystkim","Lightning Fast":"Błyskawicznie","Anywhere Access":"Dostęp z każdego miejsca","Simple PDF tools for everyone.":"Proste narzędzia PDF dla każdego.","ADVERTISEMENT":"REKLAMA"},"Svenska":{"SIMPLE. FAST. SECURE.":"ENKELT. SNABBT. SÄKERT.","All your PDF tools.":"Alla dina PDF-verktyg.","One simple place.":"Allt på ett ställe.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Allt du behöver för att redigera, konvertera, slå ihop, komprimera och skydda PDF-filer — enkelt och gratis.","Explore PDF Tools":"Utforska PDF-verktyg","Simple. Secure. Free.":"Enkelt. Säkert. Gratis.","Easy to use":"Enkelt att använda","Free tools":"Gratis verktyg","No complicated setup":"Ingen komplicerad installation","Secure Processing":"Säker bearbetning","Fast & Easy":"Snabbt och enkelt","Works Everywhere":"Fungerar överallt","WHY KIVPDF?":"VARFÖR KIVPDF?","PDF work made effortless.":"PDF-arbete utan krångel.","Privacy First":"Integritet först","Lightning Fast":"Blixtsnabbt","Anywhere Access":"Åtkomst överallt","Simple PDF tools for everyone.":"Enkla PDF-verktyg för alla.","ADVERTISEMENT":"ANNONS"},"ภาษาไทย":{"SIMPLE. FAST. SECURE.":"ง่ายดาย รวดเร็ว ปลอดภัย","All your PDF tools.":"เครื่องมือ PDF ครบครัน","One simple place.":"ทุกอย่างในที่เดียว","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"ทุกสิ่งที่คุณต้องการเพื่อแก้ไข แปลง รวม บีบอัด และปกป้องไฟล์ PDF ได้อย่างง่ายดายและฟรี","Explore PDF Tools":"สำรวจเครื่องมือ PDF","Simple. Secure. Free.":"ง่าย ปลอดภัย ฟรี","Easy to use":"ใช้งานง่าย","Free tools":"เครื่องมือฟรี","No complicated setup":"ไม่ต้องตั้งค่าซับซ้อน","Secure Processing":"ประมวลผลอย่างปลอดภัย","Fast & Easy":"รวดเร็วและง่ายดาย","Works Everywhere":"ใช้งานได้ทุกที่","WHY KIVPDF?":"ทำไมต้อง KIVPDF?","PDF work made effortless.":"จัดการ PDF ได้อย่างง่ายดาย","Privacy First":"ความเป็นส่วนตัวต้องมาก่อน","Lightning Fast":"รวดเร็วทันใจ","Anywhere Access":"เข้าถึงได้ทุกที่","Simple PDF tools for everyone.":"เครื่องมือ PDF ที่ใช้ง่ายสำหรับทุกคน","ADVERTISEMENT":"โฆษณา"},"Türkçe":{"SIMPLE. FAST. SECURE.":"BASİT. HIZLI. GÜVENLİ.","All your PDF tools.":"Tüm PDF araçlarınız.","One simple place.":"Tek bir yerde.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"PDF dosyalarınızı düzenlemek, dönüştürmek, birleştirmek, sıkıştırmak ve korumak için ihtiyacınız olan her şey — kolayca ve ücretsiz.","Explore PDF Tools":"PDF Araçlarını Keşfet","Simple. Secure. Free.":"Basit. Güvenli. Ücretsiz.","Easy to use":"Kullanımı kolay","Free tools":"Ücretsiz araçlar","No complicated setup":"Karmaşık kurulum yok","Secure Processing":"Güvenli işlem","Fast & Easy":"Hızlı ve kolay","Works Everywhere":"Her yerde çalışır","WHY KIVPDF?":"NEDEN KIVPDF?","PDF work made effortless.":"PDF işlemlerini kolaylaştırın.","Privacy First":"Önce gizlilik","Lightning Fast":"Işık hızında","Anywhere Access":"Her yerden erişim","Simple PDF tools for everyone.":"Herkes için basit PDF araçları.","ADVERTISEMENT":"REKLAM"},"Українська":{"SIMPLE. FAST. SECURE.":"ПРОСТО. ШВИДКО. БЕЗПЕЧНО.","All your PDF tools.":"Усі ваші PDF-інструменти.","One simple place.":"Усе в одному місці.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Усе необхідне для редагування, конвертації, об’єднання, стиснення та захисту PDF — легко й безкоштовно.","Explore PDF Tools":"Переглянути PDF-інструменти","Simple. Secure. Free.":"Просто. Безпечно. Безкоштовно.","Easy to use":"Легко використовувати","Free tools":"Безкоштовні інструменти","No complicated setup":"Без складного налаштування","Secure Processing":"Безпечна обробка","Fast & Easy":"Швидко та просто","Works Everywhere":"Працює всюди","WHY KIVPDF?":"ЧОМУ KIVPDF?","PDF work made effortless.":"Робота з PDF без зусиль.","Privacy First":"Конфіденційність понад усе","Lightning Fast":"Блискавично швидко","Anywhere Access":"Доступ звідусіль","Simple PDF tools for everyone.":"Прості PDF-інструменти для всіх.","ADVERTISEMENT":"РЕКЛАМА"},"Tiếng Việt":{"SIMPLE. FAST. SECURE.":"ĐƠN GIẢN. NHANH. AN TOÀN.","All your PDF tools.":"Tất cả công cụ PDF của bạn.","One simple place.":"Tất cả trong một nơi.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Mọi thứ bạn cần để chỉnh sửa, chuyển đổi, hợp nhất, nén và bảo vệ PDF — dễ dàng và miễn phí.","Explore PDF Tools":"Khám phá công cụ PDF","Simple. Secure. Free.":"Đơn giản. An toàn. Miễn phí.","Easy to use":"Dễ sử dụng","Free tools":"Công cụ miễn phí","No complicated setup":"Không cần thiết lập phức tạp","Secure Processing":"Xử lý an toàn","Fast & Easy":"Nhanh chóng và dễ dàng","Works Everywhere":"Hoạt động ở mọi nơi","WHY KIVPDF?":"TẠI SAO CHỌN KIVPDF?","PDF work made effortless.":"Xử lý PDF thật dễ dàng.","Privacy First":"Ưu tiên quyền riêng tư","Lightning Fast":"Nhanh như chớp","Anywhere Access":"Truy cập mọi nơi","Simple PDF tools for everyone.":"Công cụ PDF đơn giản cho mọi người.","ADVERTISEMENT":"QUẢNG CÁO"},"Kiswahili":{"SIMPLE. FAST. SECURE.":"RAHISI. HARAKA. SALAMA.","All your PDF tools.":"Zana zako zote za PDF.","One simple place.":"Sehemu moja rahisi.","Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.":"Kila kitu unachohitaji kuhariri, kubadilisha, kuunganisha, kubana na kulinda PDF zako — kwa urahisi na bila malipo.","Explore PDF Tools":"Chunguza Zana za PDF","Simple. Secure. Free.":"Rahisi. Salama. Bure.","Easy to use":"Rahisi kutumia","Free tools":"Zana za bure","No complicated setup":"Hakuna usanidi mgumu","Secure Processing":"Uchakataji salama","Fast & Easy":"Haraka na rahisi","Works Everywhere":"Hufanya kazi kila mahali","WHY KIVPDF?":"KWA NINI KIVPDF?","PDF work made effortless.":"Kazi za PDF kwa urahisi.","Privacy First":"Faragha kwanza","Lightning Fast":"Haraka sana","Anywhere Access":"Ufikiaji popote","Simple PDF tools for everyone.":"Zana rahisi za PDF kwa kila mtu.","ADVERTISEMENT":"TANGAZO"}};
  const extraChromeTranslations = {"Español":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIT DE HERRAMIENTAS KIVPDF","English":"Inglés","Arabic":"Árabe"},"Français":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"BOÎTE À OUTILS KIVPDF","English":"Anglais","Arabic":"Arabe"},"Deutsch":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF-WERKZEUGKASTEN","English":"Englisch","Arabic":"Arabisch"},"Italiano":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIT DI STRUMENTI KIVPDF","English":"Inglese","Arabic":"Arabo"},"Português":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIT DE FERRAMENTAS KIVPDF","English":"Inglês","Arabic":"Árabe"},"日本語":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF ツールキット","English":"英語","Arabic":"アラビア語"},"Русский":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"НАБОР ИНСТРУМЕНТОВ KIVPDF","English":"Английский","Arabic":"Арабский"},"한국어":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF 도구 모음","English":"영어","Arabic":"아랍어"},"中文 (简体)":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF 工具箱","English":"英语","Arabic":"阿拉伯语"},"中文 (繁體)":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF 工具箱","English":"英語","Arabic":"阿拉伯語"},"العربية":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"مجموعة أدوات KIVPDF","English":"الإنجليزية","Arabic":"العربية"},"Български":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"ИНСТРУМЕНТИ KIVPDF","English":"Английски","Arabic":"Арабски"},"Català":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIT D’EINES KIVPDF","English":"Anglès","Arabic":"Àrab"},"Nederlands":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF-GEREEDSCHAPSKIST","English":"Engels","Arabic":"Arabisch"},"Ελληνικά":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"ΕΡΓΑΛΕΙΟΘΗΚΗ KIVPDF","English":"Αγγλικά","Arabic":"Αραβικά"},"हिन्दी":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF टूलकिट","English":"अंग्रेज़ी","Arabic":"अरबी"},"Bahasa Indonesia":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"PERANGKAT ALAT KIVPDF","English":"Bahasa Inggris","Arabic":"Bahasa Arab"},"Bahasa Melayu":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIT ALAT KIVPDF","English":"Bahasa Inggeris","Arabic":"Bahasa Arab"},"Polski":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"ZESTAW NARZĘDZI KIVPDF","English":"Angielski","Arabic":"Arabski"},"Svenska":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF-VERKTYGSLÅDA","English":"Engelska","Arabic":"Arabiska"},"ภาษาไทย":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"ชุดเครื่องมือ KIVPDF","English":"ภาษาอังกฤษ","Arabic":"ภาษาอาหรับ"},"Türkçe":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"KIVPDF ARAÇ KUTUSU","English":"İngilizce","Arabic":"Arapça"},"Українська":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"НАБІР ІНСТРУМЕНТІВ KIVPDF","English":"Англійська","Arabic":"Арабська"},"Tiếng Việt":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"BỘ CÔNG CỤ KIVPDF","English":"Tiếng Anh","Arabic":"Tiếng Ả Rập"},"Kiswahili":{"Google AdSense":"Google AdSense","KIVPDF TOOLKIT":"MKUSANYIKO WA ZANA ZA KIVPDF","English":"Kiingereza","Arabic":"Kiarabu"}};
  const toolStatusTranslations = {"Español":{"All tools":"Todas las herramientas","Available":"Disponible","Coming soon":"Próximamente","No tools found.":"No se encontraron herramientas."},"Français":{"All tools":"Tous les outils","Available":"Disponible","Coming soon":"Bientôt disponible","No tools found.":"Aucun outil trouvé."},"Deutsch":{"All tools":"Alle Werkzeuge","Available":"Verfügbar","Coming soon":"Demnächst verfügbar","No tools found.":"Keine Werkzeuge gefunden."},"Italiano":{"All tools":"Tutti gli strumenti","Available":"Disponibile","Coming soon":"Prossimamente","No tools found.":"Nessuno strumento trovato."},"Português":{"All tools":"Todas as ferramentas","Available":"Disponível","Coming soon":"Em breve","No tools found.":"Nenhuma ferramenta encontrada."},"日本語":{"All tools":"すべてのツール","Available":"利用可能","Coming soon":"近日公開","No tools found.":"ツールが見つかりません。"},"Русский":{"All tools":"Все инструменты","Available":"Доступно","Coming soon":"Скоро появится","No tools found.":"Инструменты не найдены."},"한국어":{"All tools":"모든 도구","Available":"사용 가능","Coming soon":"출시 예정","No tools found.":"도구를 찾을 수 없습니다."},"中文 (简体)":{"All tools":"所有工具","Available":"可用","Coming soon":"即将推出","No tools found.":"未找到工具。"},"中文 (繁體)":{"All tools":"所有工具","Available":"可用","Coming soon":"即將推出","No tools found.":"找不到工具。"},"العربية":{"All tools":"كل الأدوات","Available":"متاح","Coming soon":"قريباً","No tools found.":"لم يتم العثور على أدوات."},"Български":{"All tools":"Всички инструменти","Available":"Налично","Coming soon":"Очаквайте скоро","No tools found.":"Няма намерени инструменти."},"Català":{"All tools":"Totes les eines","Available":"Disponible","Coming soon":"Pròximament","No tools found.":"No s’han trobat eines."},"Nederlands":{"All tools":"Alle tools","Available":"Beschikbaar","Coming soon":"Binnenkort beschikbaar","No tools found.":"Geen tools gevonden."},"Ελληνικά":{"All tools":"Όλα τα εργαλεία","Available":"Διαθέσιμο","Coming soon":"Σύντομα κοντά σας","No tools found.":"Δεν βρέθηκαν εργαλεία."},"हिन्दी":{"All tools":"सभी टूल","Available":"उपलब्ध","Coming soon":"जल्द आ रहा है","No tools found.":"कोई टूल नहीं मिला।"},"Bahasa Indonesia":{"All tools":"Semua alat","Available":"Tersedia","Coming soon":"Segera hadir","No tools found.":"Alat tidak ditemukan."},"Bahasa Melayu":{"All tools":"Semua alat","Available":"Tersedia","Coming soon":"Akan datang","No tools found.":"Tiada alat ditemukan."},"Polski":{"All tools":"Wszystkie narzędzia","Available":"Dostępne","Coming soon":"Wkrótce","No tools found.":"Nie znaleziono narzędzi."},"Svenska":{"All tools":"Alla verktyg","Available":"Tillgängligt","Coming soon":"Kommer snart","No tools found.":"Inga verktyg hittades."},"ภาษาไทย":{"All tools":"เครื่องมือทั้งหมด","Available":"พร้อมใช้งาน","Coming soon":"เร็ว ๆ นี้","No tools found.":"ไม่พบเครื่องมือ"},"Türkçe":{"All tools":"Tüm araçlar","Available":"Kullanılabilir","Coming soon":"Yakında","No tools found.":"Araç bulunamadı."},"Українська":{"All tools":"Усі інструменти","Available":"Доступно","Coming soon":"Незабаром","No tools found.":"Інструментів не знайдено."},"Tiếng Việt":{"All tools":"Tất cả công cụ","Available":"Có sẵn","Coming soon":"Sắp ra mắt","No tools found.":"Không tìm thấy công cụ."},"Kiswahili":{"All tools":"Zana zote","Available":"Inapatikana","Coming soon":"Inakuja hivi karibuni","No tools found.":"Hakuna zana zilizopatikana."}};
  const toolFormTranslations = {"Español":{"Extract selected pages into one PDF":"Extraer las páginas seleccionadas en un PDF","Each page as a separate PDF":"Cada página en un PDF independiente","Split into groups of pages":"Dividir en grupos de páginas","Page numbers or ranges":"Números o rangos de páginas","Pages per PDF file":"Páginas por archivo PDF","Creating page previews...":"Creando vistas previas...","Drag and drop pages to change their order.":"Arrastra y suelta las páginas para cambiar su orden.","Rotate page":"Girar página","Delete page":"Eliminar página","Move page up":"Mover página arriba","Move page left":"Mover página a la izquierda","Move page down":"Mover página abajo","Move page right":"Mover página a la derecha","Pages to extract":"Páginas para extraer","Enter page numbers or ranges separated by commas.":"Introduce números o rangos de páginas separados por comas.","Pages to rotate":"Páginas para girar","Rotation angle":"Ángulo de rotación","90° clockwise":"90° en sentido horario","270° clockwise":"270° en sentido horario","Password":"Contraseña","Confirm password":"Confirmar contraseña","At least 6 characters":"Al menos 6 caracteres","Enter password again":"Vuelve a introducir la contraseña","PDF password":"Contraseña del PDF","Enter your current PDF password":"Introduce la contraseña actual del PDF","Choose Images":"Elegir imágenes","Search PDF tools...":"Buscar herramientas PDF...","Clear":"Borrar","Filter PDF tools":"Filtrar herramientas PDF","Choose language":"Elegir idioma","Choose your language":"Elige tu idioma","CONFIDENTIAL":"CONFIDENCIAL","Enter text":"Introduce texto","Author name":"Nombre del autor","Document title":"Título del documento","Text to add to first page":"Texto para añadir a la primera página","Signature name or text":"Nombre o texto de firma","Pages to remove (e.g. 2,4-5)":"Páginas para eliminar (p. ej., 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Esta herramienta está en preparación. Estará disponible cuando el procesamiento esté listo.","Your browser could not create page previews.":"Tu navegador no pudo crear las vistas previas de las páginas.","This PDF has no pages.":"Este PDF no tiene páginas.","No pages were selected.":"No se seleccionaron páginas.","Enter page numbers, for example: 1,3,5-8.":"Introduce números de página, por ejemplo: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Rango de páginas no válido. Ejemplo: 1,3,5-8.","You cannot remove every page.":"No puedes eliminar todas las páginas.","Choose a second PDF file to compare.":"Elige un segundo archivo PDF para comparar.","Enter watermark text.":"Introduce el texto de la marca de agua.","Enter the name or signature text first.":"Introduce primero el nombre o texto de la firma.","Enter the text to add to the first page.":"Introduce el texto que quieres añadir a la primera página.","PDF comparison complete":"Comparación de PDF completada","Page counts: match":"El número de páginas coincide","Page counts: different":"El número de páginas es diferente","Your browser could not create an image canvas.":"Tu navegador no pudo crear un lienzo de imagen.","Could not create the PDF file.":"No se pudo crear el archivo PDF.","Could not create the rotated PDF.":"No se pudo crear el PDF girado.","Could not create the extracted PDF.":"No se pudo crear el PDF extraído.","Could not create the organized PDF.":"No se pudo crear el PDF organizado.","Could not create the flattened PDF.":"No se pudo crear el PDF aplanado.","Could not unlock this PDF. Check your password and try again.":"No se pudo desbloquear este PDF. Comprueba la contraseña e inténtalo de nuevo.","The protected PDF is empty or invalid.":"El PDF protegido está vacío o no es válido.","The generated PDF is empty or invalid.":"El PDF generado está vacío o no es válido.","The output is not a valid PDF file.":"El archivo de salida no es un PDF válido.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"La censura segura aún no está disponible. Dibujar cuadros negros no basta para eliminar permanentemente el texto o los datos ocultos."},"Français":{"Extract selected pages into one PDF":"Extraire les pages sélectionnées dans un PDF","Each page as a separate PDF":"Chaque page dans un PDF séparé","Split into groups of pages":"Diviser en groupes de pages","Page numbers or ranges":"Numéros ou plages de pages","Pages per PDF file":"Pages par fichier PDF","Creating page previews...":"Création des aperçus...","Drag and drop pages to change their order.":"Faites glisser les pages pour modifier leur ordre.","Rotate page":"Faire pivoter la page","Delete page":"Supprimer la page","Move page up":"Déplacer vers le haut","Move page left":"Déplacer vers la gauche","Move page down":"Déplacer vers le bas","Move page right":"Déplacer vers la droite","Pages to extract":"Pages à extraire","Enter page numbers or ranges separated by commas.":"Saisissez des numéros ou plages de pages séparés par des virgules.","Pages to rotate":"Pages à faire pivoter","Rotation angle":"Angle de rotation","90° clockwise":"90° dans le sens horaire","270° clockwise":"270° dans le sens horaire","Password":"Mot de passe","Confirm password":"Confirmer le mot de passe","At least 6 characters":"Au moins 6 caractères","Enter password again":"Saisissez à nouveau le mot de passe","PDF password":"Mot de passe du PDF","Enter your current PDF password":"Saisissez le mot de passe actuel du PDF","Choose Images":"Choisir des images","Search PDF tools...":"Rechercher des outils PDF...","Clear":"Effacer","Filter PDF tools":"Filtrer les outils PDF","Choose language":"Choisir la langue","Choose your language":"Choisissez votre langue","CONFIDENTIAL":"CONFIDENTIEL","Enter text":"Saisir du texte","Author name":"Nom de l’auteur","Document title":"Titre du document","Text to add to first page":"Texte à ajouter à la première page","Signature name or text":"Nom ou texte de signature","Pages to remove (e.g. 2,4-5)":"Pages à supprimer (ex. : 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Cet outil est en préparation. Il sera disponible lorsque le traitement sera prêt.","Your browser could not create page previews.":"Votre navigateur n’a pas pu créer les aperçus des pages.","This PDF has no pages.":"Ce PDF ne contient aucune page.","No pages were selected.":"Aucune page n’a été sélectionnée.","Enter page numbers, for example: 1,3,5-8.":"Saisissez des numéros de page, par exemple : 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Plage de pages invalide. Exemple : 1,3,5-8.","You cannot remove every page.":"Vous ne pouvez pas supprimer toutes les pages.","Choose a second PDF file to compare.":"Choisissez un deuxième fichier PDF à comparer.","Enter watermark text.":"Saisissez le texte du filigrane.","Enter the name or signature text first.":"Saisissez d’abord le nom ou le texte de signature.","Enter the text to add to the first page.":"Saisissez le texte à ajouter à la première page.","PDF comparison complete":"Comparaison des PDF terminée","Page counts: match":"Le nombre de pages correspond","Page counts: different":"Le nombre de pages est différent","Your browser could not create an image canvas.":"Votre navigateur n’a pas pu créer un canevas d’image.","Could not create the PDF file.":"Impossible de créer le fichier PDF.","Could not create the rotated PDF.":"Impossible de créer le PDF pivoté.","Could not create the extracted PDF.":"Impossible de créer le PDF extrait.","Could not create the organized PDF.":"Impossible de créer le PDF organisé.","Could not create the flattened PDF.":"Impossible de créer le PDF aplati.","Could not unlock this PDF. Check your password and try again.":"Impossible de déverrouiller ce PDF. Vérifiez le mot de passe et réessayez.","The protected PDF is empty or invalid.":"Le PDF protégé est vide ou invalide.","The generated PDF is empty or invalid.":"Le PDF généré est vide ou invalide.","The output is not a valid PDF file.":"Le fichier de sortie n’est pas un PDF valide.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"La rédaction sécurisée n’est pas encore disponible. Dessiner des rectangles noirs ne suffit pas à supprimer définitivement le texte ou les données masqués."},"Deutsch":{"Extract selected pages into one PDF":"Ausgewählte Seiten in ein PDF extrahieren","Each page as a separate PDF":"Jede Seite als separate PDF-Datei","Split into groups of pages":"In Seitengruppen aufteilen","Page numbers or ranges":"Seitenzahlen oder Bereiche","Pages per PDF file":"Seiten pro PDF-Datei","Creating page previews...":"Seitenvorschauen werden erstellt...","Drag and drop pages to change their order.":"Ziehe Seiten per Drag-and-drop, um ihre Reihenfolge zu ändern.","Rotate page":"Seite drehen","Delete page":"Seite löschen","Move page up":"Seite nach oben","Move page left":"Seite nach links","Move page down":"Seite nach unten","Move page right":"Seite nach rechts","Pages to extract":"Zu extrahierende Seiten","Enter page numbers or ranges separated by commas.":"Gib durch Kommas getrennte Seitenzahlen oder Bereiche ein.","Pages to rotate":"Zu drehende Seiten","Rotation angle":"Drehwinkel","90° clockwise":"90° im Uhrzeigersinn","270° clockwise":"270° im Uhrzeigersinn","Password":"Passwort","Confirm password":"Passwort bestätigen","At least 6 characters":"Mindestens 6 Zeichen","Enter password again":"Passwort erneut eingeben","PDF password":"PDF-Passwort","Enter your current PDF password":"Gib dein aktuelles PDF-Passwort ein","Choose Images":"Bilder auswählen","Search PDF tools...":"PDF-Tools suchen...","Clear":"Leeren","Filter PDF tools":"PDF-Tools filtern","Choose language":"Sprache auswählen","Choose your language":"Wähle deine Sprache","CONFIDENTIAL":"VERTRAULICH","Enter text":"Text eingeben","Author name":"Name des Autors","Document title":"Dokumenttitel","Text to add to first page":"Text für die erste Seite","Signature name or text":"Name oder Signaturtext","Pages to remove (e.g. 2,4-5)":"Zu entfernende Seiten (z. B. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Dieses Tool wird vorbereitet und ist verfügbar, sobald die Verarbeitung bereit ist.","Your browser could not create page previews.":"Dein Browser konnte keine Seitenvorschauen erstellen.","This PDF has no pages.":"Dieses PDF enthält keine Seiten.","No pages were selected.":"Es wurden keine Seiten ausgewählt.","Enter page numbers, for example: 1,3,5-8.":"Gib Seitenzahlen ein, z. B.: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Ungültiger Seitenbereich. Beispiel: 1,3,5-8.","You cannot remove every page.":"Du kannst nicht alle Seiten entfernen.","Choose a second PDF file to compare.":"Wähle eine zweite PDF-Datei zum Vergleichen aus.","Enter watermark text.":"Gib den Wasserzeichentext ein.","Enter the name or signature text first.":"Gib zuerst den Namen oder Signaturtext ein.","Enter the text to add to the first page.":"Gib den Text für die erste Seite ein.","PDF comparison complete":"PDF-Vergleich abgeschlossen","Page counts: match":"Seitenanzahl stimmt überein","Page counts: different":"Seitenanzahl ist unterschiedlich","Your browser could not create an image canvas.":"Dein Browser konnte keine Bildfläche erstellen.","Could not create the PDF file.":"PDF-Datei konnte nicht erstellt werden.","Could not create the rotated PDF.":"Das gedrehte PDF konnte nicht erstellt werden.","Could not create the extracted PDF.":"Das extrahierte PDF konnte nicht erstellt werden.","Could not create the organized PDF.":"Das organisierte PDF konnte nicht erstellt werden.","Could not create the flattened PDF.":"Das abgeflachte PDF konnte nicht erstellt werden.","Could not unlock this PDF. Check your password and try again.":"Dieses PDF konnte nicht entsperrt werden. Prüfe das Passwort und versuche es erneut.","The protected PDF is empty or invalid.":"Das geschützte PDF ist leer oder ungültig.","The generated PDF is empty or invalid.":"Das erzeugte PDF ist leer oder ungültig.","The output is not a valid PDF file.":"Die Ausgabedatei ist kein gültiges PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Sichere Schwärzung ist noch nicht verfügbar. Schwarze Kästchen entfernen verborgenen Text oder Daten nicht dauerhaft."},"Italiano":{"Extract selected pages into one PDF":"Estrai le pagine selezionate in un PDF","Each page as a separate PDF":"Ogni pagina in un PDF separato","Split into groups of pages":"Dividi in gruppi di pagine","Page numbers or ranges":"Numeri o intervalli di pagine","Pages per PDF file":"Pagine per file PDF","Creating page previews...":"Creazione anteprime delle pagine...","Drag and drop pages to change their order.":"Trascina le pagine per modificarne l’ordine.","Rotate page":"Ruota pagina","Delete page":"Elimina pagina","Move page up":"Sposta pagina in alto","Move page left":"Sposta pagina a sinistra","Move page down":"Sposta pagina in basso","Move page right":"Sposta pagina a destra","Pages to extract":"Pagine da estrarre","Enter page numbers or ranges separated by commas.":"Inserisci numeri o intervalli di pagine separati da virgole.","Pages to rotate":"Pagine da ruotare","Rotation angle":"Angolo di rotazione","90° clockwise":"90° in senso orario","270° clockwise":"270° in senso orario","Password":"Password","Confirm password":"Conferma password","At least 6 characters":"Almeno 6 caratteri","Enter password again":"Inserisci di nuovo la password","PDF password":"Password PDF","Enter your current PDF password":"Inserisci la password attuale del PDF","Choose Images":"Scegli immagini","Search PDF tools...":"Cerca strumenti PDF...","Clear":"Cancella","Filter PDF tools":"Filtra strumenti PDF","Choose language":"Scegli lingua","Choose your language":"Scegli la tua lingua","CONFIDENTIAL":"RISERVATO","Enter text":"Inserisci testo","Author name":"Nome autore","Document title":"Titolo documento","Text to add to first page":"Testo da aggiungere alla prima pagina","Signature name or text":"Nome o testo della firma","Pages to remove (e.g. 2,4-5)":"Pagine da rimuovere (es. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Questo strumento è in preparazione e sarà disponibile quando l’elaborazione sarà pronta.","Your browser could not create page previews.":"Il browser non è riuscito a creare le anteprime delle pagine.","This PDF has no pages.":"Questo PDF non contiene pagine.","No pages were selected.":"Non è stata selezionata alcuna pagina.","Enter page numbers, for example: 1,3,5-8.":"Inserisci numeri di pagina, ad esempio: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Intervallo di pagine non valido. Esempio: 1,3,5-8.","You cannot remove every page.":"Non puoi rimuovere tutte le pagine.","Choose a second PDF file to compare.":"Scegli un secondo PDF da confrontare.","Enter watermark text.":"Inserisci il testo della filigrana.","Enter the name or signature text first.":"Inserisci prima il nome o il testo della firma.","Enter the text to add to the first page.":"Inserisci il testo da aggiungere alla prima pagina.","PDF comparison complete":"Confronto PDF completato","Page counts: match":"Il numero di pagine corrisponde","Page counts: different":"Il numero di pagine è diverso","Your browser could not create an image canvas.":"Il browser non è riuscito a creare un canvas immagine.","Could not create the PDF file.":"Impossibile creare il file PDF.","Could not create the rotated PDF.":"Impossibile creare il PDF ruotato.","Could not create the extracted PDF.":"Impossibile creare il PDF estratto.","Could not create the organized PDF.":"Impossibile creare il PDF organizzato.","Could not create the flattened PDF.":"Impossibile creare il PDF appiattito.","Could not unlock this PDF. Check your password and try again.":"Impossibile sbloccare questo PDF. Controlla la password e riprova.","The protected PDF is empty or invalid.":"Il PDF protetto è vuoto o non valido.","The generated PDF is empty or invalid.":"Il PDF generato è vuoto o non valido.","The output is not a valid PDF file.":"Il file di output non è un PDF valido.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"La redazione sicura non è ancora disponibile. Disegnare riquadri neri non rimuove definitivamente testo o dati nascosti."},"Português":{"Extract selected pages into one PDF":"Extrair páginas selecionadas para um PDF","Each page as a separate PDF":"Cada página em um PDF separado","Split into groups of pages":"Dividir em grupos de páginas","Page numbers or ranges":"Números ou intervalos de páginas","Pages per PDF file":"Páginas por arquivo PDF","Creating page previews...":"Criando pré-visualizações...","Drag and drop pages to change their order.":"Arraste e solte as páginas para alterar a ordem.","Rotate page":"Girar página","Delete page":"Excluir página","Move page up":"Mover página para cima","Move page left":"Mover página para a esquerda","Move page down":"Mover página para baixo","Move page right":"Mover página para a direita","Pages to extract":"Páginas para extrair","Enter page numbers or ranges separated by commas.":"Digite números ou intervalos de páginas separados por vírgulas.","Pages to rotate":"Páginas para girar","Rotation angle":"Ângulo de rotação","90° clockwise":"90° no sentido horário","270° clockwise":"270° no sentido horário","Password":"Senha","Confirm password":"Confirmar senha","At least 6 characters":"Pelo menos 6 caracteres","Enter password again":"Digite a senha novamente","PDF password":"Senha do PDF","Enter your current PDF password":"Digite a senha atual do PDF","Choose Images":"Escolher imagens","Search PDF tools...":"Pesquisar ferramentas PDF...","Clear":"Limpar","Filter PDF tools":"Filtrar ferramentas PDF","Choose language":"Escolher idioma","Choose your language":"Escolha seu idioma","CONFIDENTIAL":"CONFIDENCIAL","Enter text":"Digite o texto","Author name":"Nome do autor","Document title":"Título do documento","Text to add to first page":"Texto para adicionar à primeira página","Signature name or text":"Nome ou texto da assinatura","Pages to remove (e.g. 2,4-5)":"Páginas para remover (ex.: 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Esta ferramenta está sendo preparada e estará disponível quando o processamento estiver pronto.","Your browser could not create page previews.":"Seu navegador não conseguiu criar as pré-visualizações das páginas.","This PDF has no pages.":"Este PDF não tem páginas.","No pages were selected.":"Nenhuma página foi selecionada.","Enter page numbers, for example: 1,3,5-8.":"Digite números de página, por exemplo: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Intervalo de páginas inválido. Exemplo: 1,3,5-8.","You cannot remove every page.":"Você não pode remover todas as páginas.","Choose a second PDF file to compare.":"Escolha um segundo PDF para comparar.","Enter watermark text.":"Digite o texto da marca d’água.","Enter the name or signature text first.":"Digite primeiro o nome ou texto da assinatura.","Enter the text to add to the first page.":"Digite o texto para adicionar à primeira página.","PDF comparison complete":"Comparação de PDF concluída","Page counts: match":"A quantidade de páginas corresponde","Page counts: different":"A quantidade de páginas é diferente","Your browser could not create an image canvas.":"Seu navegador não conseguiu criar uma área de imagem.","Could not create the PDF file.":"Não foi possível criar o arquivo PDF.","Could not create the rotated PDF.":"Não foi possível criar o PDF girado.","Could not create the extracted PDF.":"Não foi possível criar o PDF extraído.","Could not create the organized PDF.":"Não foi possível criar o PDF organizado.","Could not create the flattened PDF.":"Não foi possível criar o PDF achatado.","Could not unlock this PDF. Check your password and try again.":"Não foi possível desbloquear este PDF. Verifique a senha e tente novamente.","The protected PDF is empty or invalid.":"O PDF protegido está vazio ou é inválido.","The generated PDF is empty or invalid.":"O PDF gerado está vazio ou é inválido.","The output is not a valid PDF file.":"O arquivo de saída não é um PDF válido.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"A redação segura ainda não está disponível. Desenhar caixas pretas não remove permanentemente textos ou dados ocultos."},"日本語":{"Extract selected pages into one PDF":"選択したページを1つのPDFに抽出","Each page as a separate PDF":"各ページを個別のPDFにする","Split into groups of pages":"ページごとのグループに分割","Page numbers or ranges":"ページ番号または範囲","Pages per PDF file":"PDFファイルあたりのページ数","Creating page previews...":"ページプレビューを作成中...","Drag and drop pages to change their order.":"ページをドラッグ＆ドロップして順序を変更します。","Rotate page":"ページを回転","Delete page":"ページを削除","Move page up":"ページを上へ移動","Move page left":"ページを左へ移動","Move page down":"ページを下へ移動","Move page right":"ページを右へ移動","Password":"パスワード","Confirm password":"パスワードを確認","At least 6 characters":"6文字以上","Enter password again":"パスワードを再入力","PDF password":"PDFのパスワード","Enter your current PDF password":"現在のPDFパスワードを入力","Search PDF tools...":"PDFツールを検索...","Clear":"クリア","Filter PDF tools":"PDFツールを絞り込む","Choose language":"言語を選択","Choose your language":"言語を選んでください","CONFIDENTIAL":"機密","Enter text":"テキストを入力","Author name":"作成者名","Document title":"文書のタイトル","Text to add to first page":"1ページ目に追加するテキスト","Signature name or text":"署名名またはテキスト","Pages to remove (e.g. 2,4-5)":"削除するページ（例：2,4-5）","This tool is being prepared. It will appear here when processing is ready.":"このツールは準備中です。処理機能の準備ができ次第、利用可能になります。","Your browser could not create page previews.":"ブラウザーでページのプレビューを作成できませんでした。","This PDF has no pages.":"このPDFにページはありません。","No pages were selected.":"ページが選択されていません。","Enter page numbers, for example: 1,3,5-8.":"ページ番号を入力してください（例：1,3,5-8）。","Invalid page range. Example: 1,3,5-8.":"ページ範囲が無効です。例：1,3,5-8。","You cannot remove every page.":"すべてのページを削除することはできません。","Choose a second PDF file to compare.":"比較する2つ目のPDFファイルを選択してください。","Enter watermark text.":"透かしのテキストを入力してください。","Enter the name or signature text first.":"署名の名前またはテキストを先に入力してください。","Enter the text to add to the first page.":"1ページ目に追加するテキストを入力してください。","PDF comparison complete":"PDFの比較が完了しました","Page counts: match":"ページ数は一致しています","Page counts: different":"ページ数が異なります","Your browser could not create an image canvas.":"ブラウザーで画像キャンバスを作成できませんでした。","Could not create the PDF file.":"PDFファイルを作成できませんでした。","Could not create the rotated PDF.":"回転したPDFを作成できませんでした。","Could not create the extracted PDF.":"抽出したPDFを作成できませんでした。","Could not create the organized PDF.":"整理したPDFを作成できませんでした。","Could not create the flattened PDF.":"フラット化したPDFを作成できませんでした。","Could not unlock this PDF. Check your password and try again.":"PDFのロックを解除できません。パスワードを確認して再試行してください。","The protected PDF is empty or invalid.":"保護されたPDFが空か無効です。","The generated PDF is empty or invalid.":"生成されたPDFが空か無効です。","The output is not a valid PDF file.":"出力ファイルは有効なPDFではありません。","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"安全な墨消し機能はまだ利用できません。黒い四角形を描くだけでは、隠れたテキストやデータを完全に削除できません。"},"Русский":{"Extract selected pages into one PDF":"Извлечь выбранные страницы в один PDF","Each page as a separate PDF":"Каждую страницу в отдельный PDF","Split into groups of pages":"Разделить на группы страниц","Page numbers or ranges":"Номера или диапазоны страниц","Pages per PDF file":"Страниц в одном PDF-файле","Creating page previews...":"Создание предварительного просмотра страниц...","Drag and drop pages to change their order.":"Перетащите страницы, чтобы изменить их порядок.","Rotate page":"Повернуть страницу","Delete page":"Удалить страницу","Move page up":"Переместить страницу вверх","Move page left":"Переместить страницу влево","Move page down":"Переместить страницу вниз","Move page right":"Переместить страницу вправо","Password":"Пароль","Confirm password":"Подтвердите пароль","At least 6 characters":"Не менее 6 символов","Enter password again":"Введите пароль ещё раз","PDF password":"Пароль PDF","Enter your current PDF password":"Введите текущий пароль PDF","Search PDF tools...":"Поиск инструментов PDF...","Clear":"Очистить","Filter PDF tools":"Фильтр инструментов PDF","Choose language":"Выбрать язык","Choose your language":"Выберите язык","CONFIDENTIAL":"КОНФИДЕНЦИАЛЬНО","Enter text":"Введите текст","Author name":"Имя автора","Document title":"Название документа","Text to add to first page":"Текст для добавления на первую страницу","Signature name or text":"Имя или текст подписи","Pages to remove (e.g. 2,4-5)":"Страницы для удаления (например, 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Этот инструмент готовится. Он появится здесь, когда обработка будет доступна.","Your browser could not create page previews.":"Не удалось создать предварительный просмотр страниц в браузере.","This PDF has no pages.":"В этом PDF нет страниц.","No pages were selected.":"Страницы не выбраны.","Enter page numbers, for example: 1,3,5-8.":"Введите номера страниц, например: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Недопустимый диапазон страниц. Пример: 1,3,5-8.","You cannot remove every page.":"Нельзя удалить все страницы.","Choose a second PDF file to compare.":"Выберите второй PDF-файл для сравнения.","Enter watermark text.":"Введите текст водяного знака.","Enter the name or signature text first.":"Сначала введите имя или текст подписи.","Enter the text to add to the first page.":"Введите текст для добавления на первую страницу.","PDF comparison complete":"Сравнение PDF завершено","Page counts: match":"Количество страниц совпадает","Page counts: different":"Количество страниц различается","Your browser could not create an image canvas.":"Браузеру не удалось создать холст изображения.","Could not create the PDF file.":"Не удалось создать PDF-файл.","Could not create the rotated PDF.":"Не удалось создать повёрнутый PDF.","Could not create the extracted PDF.":"Не удалось создать извлечённый PDF.","Could not create the organized PDF.":"Не удалось создать упорядоченный PDF.","Could not create the flattened PDF.":"Не удалось создать сведённый PDF.","Could not unlock this PDF. Check your password and try again.":"Не удалось разблокировать PDF. Проверьте пароль и повторите попытку.","The protected PDF is empty or invalid.":"Защищённый PDF пуст или недействителен.","The generated PDF is empty or invalid.":"Созданный PDF пуст или недействителен.","The output is not a valid PDF file.":"Выходной файл не является корректным PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Безопасное редактирование пока недоступно. Чёрные прямоугольники не обеспечивают окончательное удаление скрытого текста или данных."},"한국어":{"Extract selected pages into one PDF":"선택한 페이지를 하나의 PDF로 추출","Each page as a separate PDF":"각 페이지를 별도의 PDF로 저장","Split into groups of pages":"페이지 그룹으로 분할","Page numbers or ranges":"페이지 번호 또는 범위","Pages per PDF file":"PDF 파일당 페이지 수","Creating page previews...":"페이지 미리 보기 만드는 중...","Drag and drop pages to change their order.":"페이지를 끌어다 놓아 순서를 변경하세요.","Rotate page":"페이지 회전","Delete page":"페이지 삭제","Move page up":"페이지 위로 이동","Move page left":"페이지 왼쪽으로 이동","Move page down":"페이지 아래로 이동","Move page right":"페이지 오른쪽으로 이동","Password":"비밀번호","Confirm password":"비밀번호 확인","At least 6 characters":"6자 이상","Enter password again":"비밀번호 다시 입력","PDF password":"PDF 비밀번호","Enter your current PDF password":"현재 PDF 비밀번호 입력","Search PDF tools...":"PDF 도구 검색...","Clear":"지우기","Filter PDF tools":"PDF 도구 필터","Choose language":"언어 선택","Choose your language":"언어를 선택하세요","CONFIDENTIAL":"기밀","Enter text":"텍스트 입력","Author name":"작성자 이름","Document title":"문서 제목","Text to add to first page":"첫 페이지에 추가할 텍스트","Signature name or text":"서명 이름 또는 텍스트","Pages to remove (e.g. 2,4-5)":"삭제할 페이지(예: 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"이 도구는 준비 중입니다. 처리 기능이 준비되면 여기에 표시됩니다.","Your browser could not create page previews.":"브라우저에서 페이지 미리 보기를 만들 수 없습니다.","This PDF has no pages.":"이 PDF에는 페이지가 없습니다.","No pages were selected.":"선택된 페이지가 없습니다.","Enter page numbers, for example: 1,3,5-8.":"페이지 번호를 입력하세요(예: 1,3,5-8).","Invalid page range. Example: 1,3,5-8.":"잘못된 페이지 범위입니다. 예: 1,3,5-8.","You cannot remove every page.":"모든 페이지를 삭제할 수 없습니다.","Choose a second PDF file to compare.":"비교할 두 번째 PDF 파일을 선택하세요.","Enter watermark text.":"워터마크 텍스트를 입력하세요.","Enter the name or signature text first.":"먼저 이름 또는 서명 텍스트를 입력하세요.","Enter the text to add to the first page.":"첫 페이지에 추가할 텍스트를 입력하세요.","PDF comparison complete":"PDF 비교 완료","Page counts: match":"페이지 수가 일치합니다","Page counts: different":"페이지 수가 다릅니다","Your browser could not create an image canvas.":"브라우저에서 이미지 캔버스를 만들 수 없습니다.","Could not create the PDF file.":"PDF 파일을 만들 수 없습니다.","Could not create the rotated PDF.":"회전된 PDF를 만들 수 없습니다.","Could not create the extracted PDF.":"추출한 PDF를 만들 수 없습니다.","Could not create the organized PDF.":"정리된 PDF를 만들 수 없습니다.","Could not create the flattened PDF.":"평탄화된 PDF를 만들 수 없습니다.","Could not unlock this PDF. Check your password and try again.":"PDF 잠금을 해제할 수 없습니다. 비밀번호를 확인하고 다시 시도하세요.","The protected PDF is empty or invalid.":"보호된 PDF가 비어 있거나 유효하지 않습니다.","The generated PDF is empty or invalid.":"생성된 PDF가 비어 있거나 유효하지 않습니다.","The output is not a valid PDF file.":"출력 파일이 유효한 PDF가 아닙니다.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"보안 편집 기능은 아직 제공되지 않습니다. 검은 상자를 그리는 것만으로 숨겨진 텍스트나 데이터를 영구적으로 제거할 수 없습니다."},"中文 (简体)":{"Extract selected pages into one PDF":"将选定页面提取到一个 PDF","Each page as a separate PDF":"每页单独生成一个 PDF","Split into groups of pages":"按页分组拆分","Page numbers or ranges":"页码或范围","Pages per PDF file":"每个 PDF 文件的页数","Creating page previews...":"正在创建页面预览...","Drag and drop pages to change their order.":"拖放页面以更改顺序。","Rotate page":"旋转页面","Delete page":"删除页面","Move page up":"上移页面","Move page left":"左移页面","Move page down":"下移页面","Move page right":"右移页面","Password":"密码","Confirm password":"确认密码","At least 6 characters":"至少 6 个字符","Enter password again":"再次输入密码","PDF password":"PDF 密码","Enter your current PDF password":"输入当前 PDF 密码","Search PDF tools...":"搜索 PDF 工具...","Clear":"清除","Filter PDF tools":"筛选 PDF 工具","Choose language":"选择语言","Choose your language":"请选择语言","CONFIDENTIAL":"机密","Enter text":"输入文本","Author name":"作者姓名","Document title":"文档标题","Text to add to first page":"添加到第一页的文本","Signature name or text":"签名名称或文本","Pages to remove (e.g. 2,4-5)":"要删除的页面（例如 2,4-5）","This tool is being prepared. It will appear here when processing is ready.":"此工具正在准备中，处理功能就绪后即可使用。","Your browser could not create page previews.":"浏览器无法创建页面预览。","This PDF has no pages.":"此 PDF 没有页面。","No pages were selected.":"未选择页面。","Enter page numbers, for example: 1,3,5-8.":"请输入页码，例如：1,3,5-8。","Invalid page range. Example: 1,3,5-8.":"页码范围无效。示例：1,3,5-8。","You cannot remove every page.":"无法删除所有页面。","Choose a second PDF file to compare.":"请选择第二个 PDF 文件进行比较。","Enter watermark text.":"请输入水印文本。","Enter the name or signature text first.":"请先输入姓名或签名文本。","Enter the text to add to the first page.":"请输入要添加到第一页的文本。","PDF comparison complete":"PDF 比较完成","Page counts: match":"页数一致","Page counts: different":"页数不同","Your browser could not create an image canvas.":"浏览器无法创建图像画布。","Could not create the PDF file.":"无法创建 PDF 文件。","Could not create the rotated PDF.":"无法创建旋转后的 PDF。","Could not create the extracted PDF.":"无法创建提取后的 PDF。","Could not create the organized PDF.":"无法创建整理后的 PDF。","Could not create the flattened PDF.":"无法创建扁平化 PDF。","Could not unlock this PDF. Check your password and try again.":"无法解锁此 PDF。请检查密码后重试。","The protected PDF is empty or invalid.":"受保护的 PDF 为空或无效。","The generated PDF is empty or invalid.":"生成的 PDF 为空或无效。","The output is not a valid PDF file.":"输出文件不是有效的 PDF。","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"安全涂黑功能尚不可用。仅绘制黑色方框无法永久删除隐藏文本或数据。"},"中文 (繁體)":{"Extract selected pages into one PDF":"將選取的頁面擷取成一個 PDF","Each page as a separate PDF":"每頁分別儲存為 PDF","Split into groups of pages":"依頁面群組分割","Page numbers or ranges":"頁碼或範圍","Pages per PDF file":"每個 PDF 檔案的頁數","Creating page previews...":"正在建立頁面預覽...","Drag and drop pages to change their order.":"拖放頁面以變更順序。","Rotate page":"旋轉頁面","Delete page":"刪除頁面","Move page up":"上移頁面","Move page left":"左移頁面","Move page down":"下移頁面","Move page right":"右移頁面","Password":"密碼","Confirm password":"確認密碼","At least 6 characters":"至少 6 個字元","Enter password again":"再次輸入密碼","PDF password":"PDF 密碼","Enter your current PDF password":"輸入目前的 PDF 密碼","Search PDF tools...":"搜尋 PDF 工具...","Clear":"清除","Filter PDF tools":"篩選 PDF 工具","Choose language":"選擇語言","Choose your language":"請選擇語言","CONFIDENTIAL":"機密","Enter text":"輸入文字","Author name":"作者姓名","Document title":"文件標題","Text to add to first page":"新增至第一頁的文字","Signature name or text":"簽名名稱或文字","Pages to remove (e.g. 2,4-5)":"要移除的頁面（例如 2,4-5）","This tool is being prepared. It will appear here when processing is ready.":"此工具正在準備中，處理功能就緒後即可使用。","Your browser could not create page previews.":"瀏覽器無法建立頁面預覽。","This PDF has no pages.":"此 PDF 沒有頁面。","No pages were selected.":"尚未選取頁面。","Enter page numbers, for example: 1,3,5-8.":"請輸入頁碼，例如：1,3,5-8。","Invalid page range. Example: 1,3,5-8.":"頁碼範圍無效。範例：1,3,5-8。","You cannot remove every page.":"無法移除所有頁面。","Choose a second PDF file to compare.":"請選擇第二個 PDF 檔案進行比較。","Enter watermark text.":"請輸入浮水印文字。","Enter the name or signature text first.":"請先輸入姓名或簽名文字。","Enter the text to add to the first page.":"請輸入要新增至第一頁的文字。","PDF comparison complete":"PDF 比較完成","Page counts: match":"頁數相符","Page counts: different":"頁數不同","Your browser could not create an image canvas.":"瀏覽器無法建立影像畫布。","Could not create the PDF file.":"無法建立 PDF 檔案。","Could not create the rotated PDF.":"無法建立旋轉後的 PDF。","Could not create the extracted PDF.":"無法建立擷取後的 PDF。","Could not create the organized PDF.":"無法建立整理後的 PDF。","Could not create the flattened PDF.":"無法建立扁平化 PDF。","Could not unlock this PDF. Check your password and try again.":"無法解除此 PDF 的鎖定。請檢查密碼後再試一次。","The protected PDF is empty or invalid.":"受保護的 PDF 為空或無效。","The generated PDF is empty or invalid.":"產生的 PDF 為空或無效。","The output is not a valid PDF file.":"輸出檔案不是有效的 PDF。","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"安全遮蔽功能尚未提供。僅繪製黑色方框無法永久移除隱藏文字或資料。"},"العربية":{"Extract selected pages into one PDF":"استخراج الصفحات المحددة في ملف PDF واحد","Each page as a separate PDF":"كل صفحة في ملف PDF منفصل","Split into groups of pages":"تقسيم إلى مجموعات من الصفحات","Page numbers or ranges":"أرقام الصفحات أو نطاقاتها","Pages per PDF file":"عدد الصفحات في كل ملف PDF","Creating page previews...":"جارٍ إنشاء معاينات الصفحات...","Drag and drop pages to change their order.":"اسحب الصفحات وأفلتها لتغيير ترتيبها.","Rotate page":"تدوير الصفحة","Delete page":"حذف الصفحة","Move page up":"نقل الصفحة للأعلى","Move page left":"نقل الصفحة لليسار","Move page down":"نقل الصفحة للأسفل","Move page right":"نقل الصفحة لليمين","Password":"كلمة المرور","Confirm password":"تأكيد كلمة المرور","At least 6 characters":"6 أحرف على الأقل","Enter password again":"أدخل كلمة المرور مرة أخرى","PDF password":"كلمة مرور PDF","Enter your current PDF password":"أدخل كلمة مرور PDF الحالية","Search PDF tools...":"ابحث عن أدوات PDF...","Clear":"مسح","Filter PDF tools":"تصفية أدوات PDF","Choose language":"اختر اللغة","Choose your language":"اختر لغتك","CONFIDENTIAL":"سري","Enter text":"أدخل النص","Author name":"اسم المؤلف","Document title":"عنوان المستند","Text to add to first page":"النص المراد إضافته إلى الصفحة الأولى","Signature name or text":"اسم التوقيع أو نصه","Pages to remove (e.g. 2,4-5)":"الصفحات المراد حذفها (مثال: 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"هذه الأداة قيد التجهيز. ستظهر هنا عند جاهزية المعالجة.","Your browser could not create page previews.":"تعذر على المتصفح إنشاء معاينات الصفحات.","This PDF has no pages.":"لا يحتوي ملف PDF هذا على صفحات.","No pages were selected.":"لم يتم تحديد أي صفحات.","Enter page numbers, for example: 1,3,5-8.":"أدخل أرقام الصفحات، مثال: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"نطاق الصفحات غير صالح. مثال: 1,3,5-8.","You cannot remove every page.":"لا يمكنك حذف جميع الصفحات.","Choose a second PDF file to compare.":"اختر ملف PDF ثانياً للمقارنة.","Enter watermark text.":"أدخل نص العلامة المائية.","Enter the name or signature text first.":"أدخل الاسم أو نص التوقيع أولاً.","Enter the text to add to the first page.":"أدخل النص المراد إضافته إلى الصفحة الأولى.","PDF comparison complete":"اكتملت مقارنة ملفات PDF","Page counts: match":"عدد الصفحات متطابق","Page counts: different":"عدد الصفحات مختلف","Your browser could not create an image canvas.":"تعذر على المتصفح إنشاء مساحة الصورة.","Could not create the PDF file.":"تعذر إنشاء ملف PDF.","Could not create the rotated PDF.":"تعذر إنشاء ملف PDF بعد تدويره.","Could not create the extracted PDF.":"تعذر إنشاء ملف PDF المستخرج.","Could not create the organized PDF.":"تعذر إنشاء ملف PDF المنظم.","Could not create the flattened PDF.":"تعذر إنشاء ملف PDF المسطح.","Could not unlock this PDF. Check your password and try again.":"تعذر فتح قفل ملف PDF. تحقق من كلمة المرور وحاول مجدداً.","The protected PDF is empty or invalid.":"ملف PDF المحمي فارغ أو غير صالح.","The generated PDF is empty or invalid.":"ملف PDF المُنشأ فارغ أو غير صالح.","The output is not a valid PDF file.":"ملف الإخراج ليس ملف PDF صالحاً.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"ميزة التنقيح الآمن غير متاحة بعد. رسم مربعات سوداء لا يزيل النصوص أو البيانات المخفية نهائياً."},"Български":{"Extract selected pages into one PDF":"Извличане на избраните страници в един PDF","Each page as a separate PDF":"Всяка страница в отделен PDF","Split into groups of pages":"Разделяне на групи от страници","Page numbers or ranges":"Номера или диапазони на страници","Pages per PDF file":"Страници в PDF файл","Creating page previews...":"Създаване на визуализации на страниците...","Drag and drop pages to change their order.":"Плъзнете страниците, за да промените реда им.","Rotate page":"Завъртане на страница","Delete page":"Изтриване на страница","Move page up":"Преместване нагоре","Move page left":"Преместване наляво","Move page down":"Преместване надолу","Move page right":"Преместване надясно","Password":"Парола","Confirm password":"Потвърдете паролата","At least 6 characters":"Най-малко 6 знака","Enter password again":"Въведете паролата отново","PDF password":"Парола за PDF","Enter your current PDF password":"Въведете текущата парола за PDF","Search PDF tools...":"Търсене на PDF инструменти...","Clear":"Изчистване","Filter PDF tools":"Филтриране на PDF инструменти","Choose language":"Избор на език","Choose your language":"Изберете език","CONFIDENTIAL":"ПОВЕРИТЕЛНО","Enter text":"Въведете текст","Author name":"Име на автора","Document title":"Заглавие на документа","Text to add to first page":"Текст за добавяне на първата страница","Signature name or text":"Име или текст на подписа","Pages to remove (e.g. 2,4-5)":"Страници за премахване (напр. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Този инструмент се подготвя и ще се появи тук, когато обработката е готова.","Your browser could not create page previews.":"Браузърът не успя да създаде визуализации на страниците.","This PDF has no pages.":"Този PDF няма страници.","No pages were selected.":"Няма избрани страници.","Enter page numbers, for example: 1,3,5-8.":"Въведете номера на страници, например: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Невалиден диапазон. Пример: 1,3,5-8.","You cannot remove every page.":"Не можете да премахнете всички страници.","Choose a second PDF file to compare.":"Изберете втори PDF файл за сравнение.","Enter watermark text.":"Въведете текста на водния знак.","Enter the name or signature text first.":"Първо въведете име или текст за подпис.","Enter the text to add to the first page.":"Въведете текста за добавяне на първата страница.","PDF comparison complete":"Сравняването на PDF файловете завърши","Page counts: match":"Броят страници съвпада","Page counts: different":"Броят страници е различен","Your browser could not create an image canvas.":"Браузърът не успя да създаде графично платно.","Could not create the PDF file.":"PDF файлът не можа да бъде създаден.","Could not create the rotated PDF.":"Завъртеният PDF не можа да бъде създаден.","Could not create the extracted PDF.":"Извлеченият PDF не можа да бъде създаден.","Could not create the organized PDF.":"Подреденият PDF не можа да бъде създаден.","Could not create the flattened PDF.":"Сплесканият PDF не можа да бъде създаден.","Could not unlock this PDF. Check your password and try again.":"PDF файлът не може да бъде отключен. Проверете паролата и опитайте отново.","The protected PDF is empty or invalid.":"Защитеният PDF е празен или невалиден.","The generated PDF is empty or invalid.":"Генерираният PDF е празен или невалиден.","The output is not a valid PDF file.":"Изходният файл не е валиден PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Сигурното заличаване още не е налично. Черните правоъгълници не премахват окончателно скрит текст или данни."},"Català":{"Extract selected pages into one PDF":"Extreu les pàgines seleccionades en un PDF","Each page as a separate PDF":"Cada pàgina en un PDF separat","Split into groups of pages":"Divideix en grups de pàgines","Page numbers or ranges":"Números o intervals de pàgines","Pages per PDF file":"Pàgines per fitxer PDF","Creating page previews...":"S'estan creant les previsualitzacions...","Drag and drop pages to change their order.":"Arrossega i deixa anar les pàgines per canviar-ne l'ordre.","Rotate page":"Gira la pàgina","Delete page":"Suprimeix la pàgina","Move page up":"Mou la pàgina amunt","Move page left":"Mou la pàgina a l'esquerra","Move page down":"Mou la pàgina avall","Move page right":"Mou la pàgina a la dreta","Password":"Contrasenya","Confirm password":"Confirma la contrasenya","At least 6 characters":"Com a mínim 6 caràcters","Enter password again":"Torna a introduir la contrasenya","PDF password":"Contrasenya del PDF","Enter your current PDF password":"Introdueix la contrasenya actual del PDF","Search PDF tools...":"Cerca eines PDF...","Clear":"Esborra","Filter PDF tools":"Filtra les eines PDF","Choose language":"Tria l'idioma","Choose your language":"Tria l'idioma","CONFIDENTIAL":"CONFIDENCIAL","Enter text":"Introdueix text","Author name":"Nom de l'autor","Document title":"Títol del document","Text to add to first page":"Text per afegir a la primera pàgina","Signature name or text":"Nom o text de la signatura","Pages to remove (e.g. 2,4-5)":"Pàgines per eliminar (p. ex. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Aquesta eina s'està preparant. Estarà disponible quan el processament estigui a punt.","Your browser could not create page previews.":"El navegador no ha pogut crear les previsualitzacions de les pàgines.","This PDF has no pages.":"Aquest PDF no té pàgines.","No pages were selected.":"No s'ha seleccionat cap pàgina.","Enter page numbers, for example: 1,3,5-8.":"Introdueix números de pàgina, per exemple: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Interval de pàgines no vàlid. Exemple: 1,3,5-8.","You cannot remove every page.":"No pots eliminar totes les pàgines.","Choose a second PDF file to compare.":"Tria un segon fitxer PDF per comparar.","Enter watermark text.":"Introdueix el text de la marca d'aigua.","Enter the name or signature text first.":"Introdueix primer el nom o el text de la signatura.","Enter the text to add to the first page.":"Introdueix el text que vols afegir a la primera pàgina.","PDF comparison complete":"Comparació de PDF completada","Page counts: match":"El nombre de pàgines coincideix","Page counts: different":"El nombre de pàgines és diferent","Your browser could not create an image canvas.":"El navegador no ha pogut crear un llenç d'imatge.","Could not create the PDF file.":"No s'ha pogut crear el fitxer PDF.","Could not create the rotated PDF.":"No s'ha pogut crear el PDF girat.","Could not create the extracted PDF.":"No s'ha pogut crear el PDF extret.","Could not create the organized PDF.":"No s'ha pogut crear el PDF organitzat.","Could not create the flattened PDF.":"No s'ha pogut crear el PDF aplanat.","Could not unlock this PDF. Check your password and try again.":"No s'ha pogut desbloquejar aquest PDF. Comprova la contrasenya i torna-ho a provar.","The protected PDF is empty or invalid.":"El PDF protegit és buit o no és vàlid.","The generated PDF is empty or invalid.":"El PDF generat és buit o no és vàlid.","The output is not a valid PDF file.":"El fitxer de sortida no és un PDF vàlid.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"La redacció segura encara no està disponible. Dibuixar quadres negres no elimina permanentment el text ni les dades ocultes."},"Nederlands":{"Extract selected pages into one PDF":"Geselecteerde pagina's in één PDF extraheren","Each page as a separate PDF":"Elke pagina als afzonderlijke PDF","Split into groups of pages":"Opsplitsen in groepen pagina's","Page numbers or ranges":"Paginanummers of bereiken","Pages per PDF file":"Pagina's per PDF-bestand","Creating page previews...":"Paginavoorbeelden maken...","Drag and drop pages to change their order.":"Sleep pagina's om de volgorde te wijzigen.","Rotate page":"Pagina draaien","Delete page":"Pagina verwijderen","Move page up":"Pagina omhoog verplaatsen","Move page left":"Pagina naar links verplaatsen","Move page down":"Pagina omlaag verplaatsen","Move page right":"Pagina naar rechts verplaatsen","Password":"Wachtwoord","Confirm password":"Wachtwoord bevestigen","At least 6 characters":"Minimaal 6 tekens","Enter password again":"Voer het wachtwoord opnieuw in","PDF password":"PDF-wachtwoord","Enter your current PDF password":"Voer het huidige PDF-wachtwoord in","Search PDF tools...":"PDF-tools zoeken...","Clear":"Wissen","Filter PDF tools":"PDF-tools filteren","Choose language":"Taal kiezen","Choose your language":"Kies je taal","CONFIDENTIAL":"VERTROUWELIJK","Enter text":"Tekst invoeren","Author name":"Naam auteur","Document title":"Documenttitel","Text to add to first page":"Tekst om aan de eerste pagina toe te voegen","Signature name or text":"Naam of tekst van handtekening","Pages to remove (e.g. 2,4-5)":"Te verwijderen pagina's (bijv. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Deze tool wordt voorbereid en verschijnt zodra de verwerking gereed is.","Your browser could not create page previews.":"Je browser kon geen paginavoorbeelden maken.","This PDF has no pages.":"Deze PDF bevat geen pagina's.","No pages were selected.":"Er zijn geen pagina's geselecteerd.","Enter page numbers, for example: 1,3,5-8.":"Voer paginanummers in, bijvoorbeeld: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Ongeldig paginabereik. Voorbeeld: 1,3,5-8.","You cannot remove every page.":"Je kunt niet alle pagina's verwijderen.","Choose a second PDF file to compare.":"Kies een tweede PDF-bestand om te vergelijken.","Enter watermark text.":"Voer de watermerktekst in.","Enter the name or signature text first.":"Voer eerst de naam of handtekeningstekst in.","Enter the text to add to the first page.":"Voer de tekst in die je aan de eerste pagina wilt toevoegen.","PDF comparison complete":"PDF-vergelijking voltooid","Page counts: match":"Het aantal pagina's komt overeen","Page counts: different":"Het aantal pagina's verschilt","Your browser could not create an image canvas.":"Je browser kon geen afbeeldingscanvas maken.","Could not create the PDF file.":"PDF-bestand kon niet worden gemaakt.","Could not create the rotated PDF.":"Gedraaide PDF kon niet worden gemaakt.","Could not create the extracted PDF.":"Geëxtraheerde PDF kon niet worden gemaakt.","Could not create the organized PDF.":"Geordende PDF kon niet worden gemaakt.","Could not create the flattened PDF.":"Afgevlakte PDF kon niet worden gemaakt.","Could not unlock this PDF. Check your password and try again.":"Deze PDF kan niet worden ontgrendeld. Controleer het wachtwoord en probeer het opnieuw.","The protected PDF is empty or invalid.":"De beveiligde PDF is leeg of ongeldig.","The generated PDF is empty or invalid.":"De gemaakte PDF is leeg of ongeldig.","The output is not a valid PDF file.":"Het uitvoerbestand is geen geldige PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Veilig redigeren is nog niet beschikbaar. Zwarte vakken tekenen verwijdert verborgen tekst of gegevens niet permanent."},"Ελληνικά":{"Extract selected pages into one PDF":"Εξαγωγή επιλεγμένων σελίδων σε ένα PDF","Each page as a separate PDF":"Κάθε σελίδα σε ξεχωριστό PDF","Split into groups of pages":"Διαίρεση σε ομάδες σελίδων","Page numbers or ranges":"Αριθμοί ή εύρη σελίδων","Pages per PDF file":"Σελίδες ανά αρχείο PDF","Creating page previews...":"Δημιουργία προεπισκοπήσεων σελίδων...","Drag and drop pages to change their order.":"Σύρετε και αποθέστε τις σελίδες για να αλλάξετε τη σειρά τους.","Rotate page":"Περιστροφή σελίδας","Delete page":"Διαγραφή σελίδας","Move page up":"Μετακίνηση σελίδας επάνω","Move page left":"Μετακίνηση σελίδας αριστερά","Move page down":"Μετακίνηση σελίδας κάτω","Move page right":"Μετακίνηση σελίδας δεξιά","Password":"Κωδικός πρόσβασης","Confirm password":"Επιβεβαίωση κωδικού πρόσβασης","At least 6 characters":"Τουλάχιστον 6 χαρακτήρες","Enter password again":"Εισαγάγετε ξανά τον κωδικό πρόσβασης","PDF password":"Κωδικός PDF","Enter your current PDF password":"Εισαγάγετε τον τρέχοντα κωδικό PDF","Search PDF tools...":"Αναζήτηση εργαλείων PDF...","Clear":"Εκκαθάριση","Filter PDF tools":"Φιλτράρισμα εργαλείων PDF","Choose language":"Επιλογή γλώσσας","Choose your language":"Επιλέξτε τη γλώσσα σας","CONFIDENTIAL":"ΕΜΠΙΣΤΕΥΤΙΚΟ","Enter text":"Εισαγωγή κειμένου","Author name":"Όνομα συντάκτη","Document title":"Τίτλος εγγράφου","Text to add to first page":"Κείμενο για προσθήκη στην πρώτη σελίδα","Signature name or text":"Όνομα ή κείμενο υπογραφής","Pages to remove (e.g. 2,4-5)":"Σελίδες προς αφαίρεση (π.χ. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Αυτό το εργαλείο προετοιμάζεται και θα εμφανιστεί όταν είναι έτοιμη η επεξεργασία.","Your browser could not create page previews.":"Το πρόγραμμα περιήγησης δεν μπόρεσε να δημιουργήσει προεπισκοπήσεις σελίδων.","This PDF has no pages.":"Αυτό το PDF δεν έχει σελίδες.","No pages were selected.":"Δεν επιλέχθηκαν σελίδες.","Enter page numbers, for example: 1,3,5-8.":"Εισαγάγετε αριθμούς σελίδων, π.χ.: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Μη έγκυρο εύρος σελίδων. Παράδειγμα: 1,3,5-8.","You cannot remove every page.":"Δεν μπορείτε να αφαιρέσετε όλες τις σελίδες.","Choose a second PDF file to compare.":"Επιλέξτε ένα δεύτερο αρχείο PDF για σύγκριση.","Enter watermark text.":"Εισαγάγετε το κείμενο του υδατογραφήματος.","Enter the name or signature text first.":"Εισαγάγετε πρώτα το όνομα ή το κείμενο υπογραφής.","Enter the text to add to the first page.":"Εισαγάγετε το κείμενο που θα προστεθεί στην πρώτη σελίδα.","PDF comparison complete":"Η σύγκριση PDF ολοκληρώθηκε","Page counts: match":"Ο αριθμός σελίδων ταιριάζει","Page counts: different":"Ο αριθμός σελίδων διαφέρει","Your browser could not create an image canvas.":"Το πρόγραμμα περιήγησης δεν μπόρεσε να δημιουργήσει καμβά εικόνας.","Could not create the PDF file.":"Δεν ήταν δυνατή η δημιουργία του αρχείου PDF.","Could not create the rotated PDF.":"Δεν ήταν δυνατή η δημιουργία του περιστραμμένου PDF.","Could not create the extracted PDF.":"Δεν ήταν δυνατή η δημιουργία του εξαχθέντος PDF.","Could not create the organized PDF.":"Δεν ήταν δυνατή η δημιουργία του οργανωμένου PDF.","Could not create the flattened PDF.":"Δεν ήταν δυνατή η δημιουργία του ισοπεδωμένου PDF.","Could not unlock this PDF. Check your password and try again.":"Δεν ήταν δυνατό το ξεκλείδωμα αυτού του PDF. Ελέγξτε τον κωδικό και δοκιμάστε ξανά.","The protected PDF is empty or invalid.":"Το προστατευμένο PDF είναι κενό ή μη έγκυρο.","The generated PDF is empty or invalid.":"Το PDF που δημιουργήθηκε είναι κενό ή μη έγκυρο.","The output is not a valid PDF file.":"Το αρχείο εξόδου δεν είναι έγκυρο PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Η ασφαλής απόκρυψη δεν είναι ακόμη διαθέσιμη. Τα μαύρα πλαίσια δεν αφαιρούν οριστικά κρυφό κείμενο ή δεδομένα."},"हिन्दी":{"Extract selected pages into one PDF":"चुने हुए पेज एक PDF में निकालें","Each page as a separate PDF":"हर पेज अलग PDF में","Split into groups of pages":"पेजों के समूहों में विभाजित करें","Page numbers or ranges":"पेज नंबर या रेंज","Pages per PDF file":"प्रति PDF फ़ाइल पेज","Creating page previews...":"पेज प्रीव्यू बनाए जा रहे हैं...","Drag and drop pages to change their order.":"क्रम बदलने के लिए पेजों को खींचकर छोड़ें।","Rotate page":"पेज घुमाएँ","Delete page":"पेज हटाएँ","Move page up":"पेज ऊपर ले जाएँ","Move page left":"पेज बाएँ ले जाएँ","Move page down":"पेज नीचे ले जाएँ","Move page right":"पेज दाएँ ले जाएँ","Password":"पासवर्ड","Confirm password":"पासवर्ड की पुष्टि करें","At least 6 characters":"कम से कम 6 अक्षर","Enter password again":"पासवर्ड फिर से दर्ज करें","PDF password":"PDF पासवर्ड","Enter your current PDF password":"अपना मौजूदा PDF पासवर्ड दर्ज करें","Search PDF tools...":"PDF टूल खोजें...","Clear":"साफ़ करें","Filter PDF tools":"PDF टूल फ़िल्टर करें","Choose language":"भाषा चुनें","Choose your language":"अपनी भाषा चुनें","CONFIDENTIAL":"गोपनीय","Enter text":"टेक्स्ट दर्ज करें","Author name":"लेखक का नाम","Document title":"दस्तावेज़ का शीर्षक","Text to add to first page":"पहले पेज पर जोड़ने के लिए टेक्स्ट","Signature name or text":"हस्ताक्षर का नाम या टेक्स्ट","Pages to remove (e.g. 2,4-5)":"हटाने के लिए पेज (जैसे 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"यह टूल तैयार किया जा रहा है। प्रोसेसिंग तैयार होने पर यह यहाँ उपलब्ध होगा।","Your browser could not create page previews.":"आपका ब्राउज़र पेज प्रीव्यू नहीं बना सका।","This PDF has no pages.":"इस PDF में कोई पेज नहीं है।","No pages were selected.":"कोई पेज नहीं चुना गया।","Enter page numbers, for example: 1,3,5-8.":"पेज नंबर दर्ज करें, उदाहरण: 1,3,5-8।","Invalid page range. Example: 1,3,5-8.":"पेज रेंज अमान्य है। उदाहरण: 1,3,5-8।","You cannot remove every page.":"आप सभी पेज नहीं हटा सकते।","Choose a second PDF file to compare.":"तुलना के लिए दूसरी PDF फ़ाइल चुनें।","Enter watermark text.":"वॉटरमार्क टेक्स्ट दर्ज करें।","Enter the name or signature text first.":"पहले नाम या हस्ताक्षर का टेक्स्ट दर्ज करें।","Enter the text to add to the first page.":"पहले पेज पर जोड़ने के लिए टेक्स्ट दर्ज करें।","PDF comparison complete":"PDF तुलना पूरी हुई","Page counts: match":"पेजों की संख्या समान है","Page counts: different":"पेजों की संख्या अलग है","Your browser could not create an image canvas.":"आपका ब्राउज़र इमेज कैनवास नहीं बना सका।","Could not create the PDF file.":"PDF फ़ाइल नहीं बनाई जा सकी।","Could not create the rotated PDF.":"घुमाई गई PDF नहीं बनाई जा सकी।","Could not create the extracted PDF.":"निकाली गई PDF नहीं बनाई जा सकी।","Could not create the organized PDF.":"व्यवस्थित PDF नहीं बनाई जा सकी।","Could not create the flattened PDF.":"फ़्लैटन की गई PDF नहीं बनाई जा सकी।","Could not unlock this PDF. Check your password and try again.":"इस PDF को अनलॉक नहीं किया जा सका। पासवर्ड जाँचें और फिर कोशिश करें।","The protected PDF is empty or invalid.":"सुरक्षित PDF खाली या अमान्य है।","The generated PDF is empty or invalid.":"बनाई गई PDF खाली या अमान्य है।","The output is not a valid PDF file.":"आउटपुट फ़ाइल मान्य PDF नहीं है।","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"सुरक्षित रिडैक्शन अभी उपलब्ध नहीं है। काले बॉक्स बनाने से छिपा हुआ टेक्स्ट या डेटा स्थायी रूप से नहीं हटता।"},"Bahasa Indonesia":{"Extract selected pages into one PDF":"Ekstrak halaman yang dipilih ke satu PDF","Each page as a separate PDF":"Setiap halaman sebagai PDF terpisah","Split into groups of pages":"Pisahkan menjadi kelompok halaman","Page numbers or ranges":"Nomor atau rentang halaman","Pages per PDF file":"Halaman per file PDF","Creating page previews...":"Membuat pratinjau halaman...","Drag and drop pages to change their order.":"Seret dan lepas halaman untuk mengubah urutannya.","Rotate page":"Putar halaman","Delete page":"Hapus halaman","Move page up":"Pindahkan halaman ke atas","Move page left":"Pindahkan halaman ke kiri","Move page down":"Pindahkan halaman ke bawah","Move page right":"Pindahkan halaman ke kanan","Password":"Kata sandi","Confirm password":"Konfirmasi kata sandi","At least 6 characters":"Minimal 6 karakter","Enter password again":"Masukkan kata sandi lagi","PDF password":"Kata sandi PDF","Enter your current PDF password":"Masukkan kata sandi PDF saat ini","Search PDF tools...":"Cari alat PDF...","Clear":"Hapus","Filter PDF tools":"Filter alat PDF","Choose language":"Pilih bahasa","Choose your language":"Pilih bahasa Anda","CONFIDENTIAL":"RAHASIA","Enter text":"Masukkan teks","Author name":"Nama penulis","Document title":"Judul dokumen","Text to add to first page":"Teks untuk ditambahkan ke halaman pertama","Signature name or text":"Nama atau teks tanda tangan","Pages to remove (e.g. 2,4-5)":"Halaman yang akan dihapus (mis. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Alat ini sedang disiapkan dan akan tersedia setelah pemrosesan siap.","Your browser could not create page previews.":"Browser Anda tidak dapat membuat pratinjau halaman.","This PDF has no pages.":"PDF ini tidak memiliki halaman.","No pages were selected.":"Tidak ada halaman yang dipilih.","Enter page numbers, for example: 1,3,5-8.":"Masukkan nomor halaman, misalnya: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Rentang halaman tidak valid. Contoh: 1,3,5-8.","You cannot remove every page.":"Anda tidak dapat menghapus semua halaman.","Choose a second PDF file to compare.":"Pilih file PDF kedua untuk dibandingkan.","Enter watermark text.":"Masukkan teks watermark.","Enter the name or signature text first.":"Masukkan nama atau teks tanda tangan terlebih dahulu.","Enter the text to add to the first page.":"Masukkan teks yang akan ditambahkan ke halaman pertama.","PDF comparison complete":"Perbandingan PDF selesai","Page counts: match":"Jumlah halaman cocok","Page counts: different":"Jumlah halaman berbeda","Your browser could not create an image canvas.":"Browser Anda tidak dapat membuat kanvas gambar.","Could not create the PDF file.":"File PDF tidak dapat dibuat.","Could not create the rotated PDF.":"PDF yang diputar tidak dapat dibuat.","Could not create the extracted PDF.":"PDF hasil ekstraksi tidak dapat dibuat.","Could not create the organized PDF.":"PDF yang diatur tidak dapat dibuat.","Could not create the flattened PDF.":"PDF yang diratakan tidak dapat dibuat.","Could not unlock this PDF. Check your password and try again.":"PDF ini tidak dapat dibuka kuncinya. Periksa kata sandi dan coba lagi.","The protected PDF is empty or invalid.":"PDF yang dilindungi kosong atau tidak valid.","The generated PDF is empty or invalid.":"PDF yang dibuat kosong atau tidak valid.","The output is not a valid PDF file.":"File keluaran bukan PDF yang valid.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Redaksi aman belum tersedia. Menggambar kotak hitam tidak menghapus teks atau data tersembunyi secara permanen."},"Bahasa Melayu":{"Extract selected pages into one PDF":"Ekstrak halaman yang dipilih ke dalam satu PDF","Each page as a separate PDF":"Setiap halaman sebagai PDF berasingan","Split into groups of pages":"Pisahkan kepada kumpulan halaman","Page numbers or ranges":"Nombor atau julat halaman","Pages per PDF file":"Halaman bagi setiap fail PDF","Creating page previews...":"Mencipta pratonton halaman...","Drag and drop pages to change their order.":"Seret dan lepaskan halaman untuk mengubah susunannya.","Rotate page":"Putar halaman","Delete page":"Padam halaman","Move page up":"Alih halaman ke atas","Move page left":"Alih halaman ke kiri","Move page down":"Alih halaman ke bawah","Move page right":"Alih halaman ke kanan","Password":"Kata laluan","Confirm password":"Sahkan kata laluan","At least 6 characters":"Sekurang-kurangnya 6 aksara","Enter password again":"Masukkan kata laluan sekali lagi","PDF password":"Kata laluan PDF","Enter your current PDF password":"Masukkan kata laluan PDF semasa","Search PDF tools...":"Cari alat PDF...","Clear":"Kosongkan","Filter PDF tools":"Tapis alat PDF","Choose language":"Pilih bahasa","Choose your language":"Pilih bahasa anda","CONFIDENTIAL":"SULIT","Enter text":"Masukkan teks","Author name":"Nama pengarang","Document title":"Tajuk dokumen","Text to add to first page":"Teks untuk ditambah pada halaman pertama","Signature name or text":"Nama atau teks tandatangan","Pages to remove (e.g. 2,4-5)":"Halaman untuk dibuang (cth. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Alat ini sedang disediakan dan akan tersedia apabila pemprosesan sedia.","Your browser could not create page previews.":"Pelayar anda tidak dapat mencipta pratonton halaman.","This PDF has no pages.":"PDF ini tidak mempunyai halaman.","No pages were selected.":"Tiada halaman dipilih.","Enter page numbers, for example: 1,3,5-8.":"Masukkan nombor halaman, contohnya: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Julat halaman tidak sah. Contoh: 1,3,5-8.","You cannot remove every page.":"Anda tidak boleh membuang semua halaman.","Choose a second PDF file to compare.":"Pilih fail PDF kedua untuk dibandingkan.","Enter watermark text.":"Masukkan teks tera air.","Enter the name or signature text first.":"Masukkan nama atau teks tandatangan dahulu.","Enter the text to add to the first page.":"Masukkan teks untuk ditambah pada halaman pertama.","PDF comparison complete":"Perbandingan PDF selesai","Page counts: match":"Bilangan halaman sepadan","Page counts: different":"Bilangan halaman berbeza","Your browser could not create an image canvas.":"Pelayar anda tidak dapat mencipta kanvas imej.","Could not create the PDF file.":"Fail PDF tidak dapat dicipta.","Could not create the rotated PDF.":"PDF yang diputar tidak dapat dicipta.","Could not create the extracted PDF.":"PDF yang diekstrak tidak dapat dicipta.","Could not create the organized PDF.":"PDF yang disusun tidak dapat dicipta.","Could not create the flattened PDF.":"PDF yang diratakan tidak dapat dicipta.","Could not unlock this PDF. Check your password and try again.":"PDF ini tidak dapat dibuka kuncinya. Semak kata laluan dan cuba lagi.","The protected PDF is empty or invalid.":"PDF yang dilindungi kosong atau tidak sah.","The generated PDF is empty or invalid.":"PDF yang dijana kosong atau tidak sah.","The output is not a valid PDF file.":"Fail output bukan PDF yang sah.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Redaksi selamat belum tersedia. Melukis kotak hitam tidak membuang teks atau data tersembunyi secara kekal."},"Polski":{"Extract selected pages into one PDF":"Wyodrębnij wybrane strony do jednego pliku PDF","Each page as a separate PDF":"Każda strona jako osobny plik PDF","Split into groups of pages":"Podziel na grupy stron","Page numbers or ranges":"Numery lub zakresy stron","Pages per PDF file":"Stron na plik PDF","Creating page previews...":"Tworzenie podglądu stron...","Drag and drop pages to change their order.":"Przeciągnij strony, aby zmienić ich kolejność.","Rotate page":"Obróć stronę","Delete page":"Usuń stronę","Move page up":"Przenieś stronę w górę","Move page left":"Przenieś stronę w lewo","Move page down":"Przenieś stronę w dół","Move page right":"Przenieś stronę w prawo","Password":"Hasło","Confirm password":"Potwierdź hasło","At least 6 characters":"Co najmniej 6 znaków","Enter password again":"Wpisz hasło ponownie","PDF password":"Hasło do PDF","Enter your current PDF password":"Wpisz obecne hasło do PDF","Search PDF tools...":"Szukaj narzędzi PDF...","Clear":"Wyczyść","Filter PDF tools":"Filtruj narzędzia PDF","Choose language":"Wybierz język","Choose your language":"Wybierz swój język","CONFIDENTIAL":"POUFNE","Enter text":"Wpisz tekst","Author name":"Imię i nazwisko autora","Document title":"Tytuł dokumentu","Text to add to first page":"Tekst do dodania na pierwszej stronie","Signature name or text":"Nazwa lub tekst podpisu","Pages to remove (e.g. 2,4-5)":"Strony do usunięcia (np. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"To narzędzie jest przygotowywane. Będzie dostępne, gdy funkcja przetwarzania będzie gotowa.","Your browser could not create page previews.":"Przeglądarka nie mogła utworzyć podglądu stron.","This PDF has no pages.":"Ten plik PDF nie zawiera stron.","No pages were selected.":"Nie wybrano żadnych stron.","Enter page numbers, for example: 1,3,5-8.":"Wpisz numery stron, np.: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Nieprawidłowy zakres stron. Przykład: 1,3,5-8.","You cannot remove every page.":"Nie możesz usunąć wszystkich stron.","Choose a second PDF file to compare.":"Wybierz drugi plik PDF do porównania.","Enter watermark text.":"Wpisz tekst znaku wodnego.","Enter the name or signature text first.":"Najpierw wpisz nazwę lub tekst podpisu.","Enter the text to add to the first page.":"Wpisz tekst do dodania na pierwszej stronie.","PDF comparison complete":"Porównanie plików PDF zakończone","Page counts: match":"Liczba stron jest zgodna","Page counts: different":"Liczba stron jest różna","Your browser could not create an image canvas.":"Przeglądarka nie mogła utworzyć obszaru obrazu.","Could not create the PDF file.":"Nie można utworzyć pliku PDF.","Could not create the rotated PDF.":"Nie można utworzyć obróconego pliku PDF.","Could not create the extracted PDF.":"Nie można utworzyć wyodrębnionego pliku PDF.","Could not create the organized PDF.":"Nie można utworzyć uporządkowanego pliku PDF.","Could not create the flattened PDF.":"Nie można utworzyć spłaszczonego pliku PDF.","Could not unlock this PDF. Check your password and try again.":"Nie można odblokować tego pliku PDF. Sprawdź hasło i spróbuj ponownie.","The protected PDF is empty or invalid.":"Zabezpieczony plik PDF jest pusty lub nieprawidłowy.","The generated PDF is empty or invalid.":"Wygenerowany plik PDF jest pusty lub nieprawidłowy.","The output is not a valid PDF file.":"Plik wyjściowy nie jest prawidłowym plikiem PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Bezpieczne redagowanie nie jest jeszcze dostępne. Narysowanie czarnych pól nie usuwa trwale ukrytego tekstu ani danych."},"Svenska":{"Extract selected pages into one PDF":"Extrahera valda sidor till en PDF","Each page as a separate PDF":"Varje sida som en separat PDF","Split into groups of pages":"Dela upp i sidgrupper","Page numbers or ranges":"Sidnummer eller intervall","Pages per PDF file":"Sidor per PDF-fil","Creating page previews...":"Skapar sidförhandsvisningar...","Drag and drop pages to change their order.":"Dra och släpp sidorna för att ändra ordning.","Rotate page":"Rotera sida","Delete page":"Ta bort sida","Move page up":"Flytta sida uppåt","Move page left":"Flytta sida åt vänster","Move page down":"Flytta sida nedåt","Move page right":"Flytta sida åt höger","Password":"Lösenord","Confirm password":"Bekräfta lösenord","At least 6 characters":"Minst 6 tecken","Enter password again":"Ange lösenordet igen","PDF password":"PDF-lösenord","Enter your current PDF password":"Ange ditt nuvarande PDF-lösenord","Search PDF tools...":"Sök PDF-verktyg...","Clear":"Rensa","Filter PDF tools":"Filtrera PDF-verktyg","Choose language":"Välj språk","Choose your language":"Välj ditt språk","CONFIDENTIAL":"KONFIDENTIELLT","Enter text":"Ange text","Author name":"Författarens namn","Document title":"Dokumenttitel","Text to add to first page":"Text att lägga till på första sidan","Signature name or text":"Signaturnamn eller text","Pages to remove (e.g. 2,4-5)":"Sidor att ta bort (t.ex. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Det här verktyget förbereds och visas här när bearbetningen är klar.","Your browser could not create page previews.":"Webbläsaren kunde inte skapa sidförhandsvisningar.","This PDF has no pages.":"Den här PDF-filen har inga sidor.","No pages were selected.":"Inga sidor har valts.","Enter page numbers, for example: 1,3,5-8.":"Ange sidnummer, till exempel: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Ogiltigt sidintervall. Exempel: 1,3,5-8.","You cannot remove every page.":"Du kan inte ta bort alla sidor.","Choose a second PDF file to compare.":"Välj en andra PDF-fil att jämföra med.","Enter watermark text.":"Ange vattenstämpelns text.","Enter the name or signature text first.":"Ange först namn eller signaturtext.","Enter the text to add to the first page.":"Ange texten som ska läggas till på första sidan.","PDF comparison complete":"PDF-jämförelsen är klar","Page counts: match":"Sidantalet stämmer","Page counts: different":"Sidantalet skiljer sig","Your browser could not create an image canvas.":"Webbläsaren kunde inte skapa en bildyta.","Could not create the PDF file.":"Det gick inte att skapa PDF-filen.","Could not create the rotated PDF.":"Det gick inte att skapa den roterade PDF-filen.","Could not create the extracted PDF.":"Det gick inte att skapa den extraherade PDF-filen.","Could not create the organized PDF.":"Det gick inte att skapa den organiserade PDF-filen.","Could not create the flattened PDF.":"Det gick inte att skapa den utplattade PDF-filen.","Could not unlock this PDF. Check your password and try again.":"Det gick inte att låsa upp PDF-filen. Kontrollera lösenordet och försök igen.","The protected PDF is empty or invalid.":"Den skyddade PDF-filen är tom eller ogiltig.","The generated PDF is empty or invalid.":"Den skapade PDF-filen är tom eller ogiltig.","The output is not a valid PDF file.":"Utdatafilen är inte en giltig PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Säker maskning är inte tillgänglig ännu. Svarta rutor tar inte bort dold text eller data permanent."},"ภาษาไทย":{"Extract selected pages into one PDF":"แยกหน้าที่เลือกเป็น PDF ไฟล์เดียว","Each page as a separate PDF":"แยกแต่ละหน้าเป็น PDF คนละไฟล์","Split into groups of pages":"แบ่งเป็นกลุ่มหน้า","Page numbers or ranges":"หมายเลขหน้าหรือช่วงหน้า","Pages per PDF file":"จำนวนหน้าต่อไฟล์ PDF","Creating page previews...":"กำลังสร้างตัวอย่างหน้า...","Drag and drop pages to change their order.":"ลากและวางหน้าเพื่อเปลี่ยนลำดับ","Rotate page":"หมุนหน้า","Delete page":"ลบหน้า","Move page up":"ย้ายหน้าขึ้น","Move page left":"ย้ายหน้าไปทางซ้าย","Move page down":"ย้ายหน้าลง","Move page right":"ย้ายหน้าไปทางขวา","Password":"รหัสผ่าน","Confirm password":"ยืนยันรหัสผ่าน","At least 6 characters":"อย่างน้อย 6 ตัวอักษร","Enter password again":"ป้อนรหัสผ่านอีกครั้ง","PDF password":"รหัสผ่าน PDF","Enter your current PDF password":"ป้อนรหัสผ่าน PDF ปัจจุบัน","Search PDF tools...":"ค้นหาเครื่องมือ PDF...","Clear":"ล้าง","Filter PDF tools":"กรองเครื่องมือ PDF","Choose language":"เลือกภาษา","Choose your language":"เลือกภาษาของคุณ","CONFIDENTIAL":"เป็นความลับ","Enter text":"ป้อนข้อความ","Author name":"ชื่อผู้เขียน","Document title":"ชื่อเอกสาร","Text to add to first page":"ข้อความที่จะเพิ่มในหน้าแรก","Signature name or text":"ชื่อหรือลายเซ็น","Pages to remove (e.g. 2,4-5)":"หน้าที่ต้องการลบ (เช่น 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"เครื่องมือนี้กำลังอยู่ระหว่างเตรียมการและจะพร้อมใช้งานเมื่อระบบประมวลผลเสร็จ","Your browser could not create page previews.":"เบราว์เซอร์ไม่สามารถสร้างตัวอย่างหน้าได้","This PDF has no pages.":"PDF นี้ไม่มีหน้า","No pages were selected.":"ไม่ได้เลือกหน้าใด","Enter page numbers, for example: 1,3,5-8.":"ป้อนหมายเลขหน้า เช่น 1,3,5-8","Invalid page range. Example: 1,3,5-8.":"ช่วงหน้าไม่ถูกต้อง ตัวอย่าง: 1,3,5-8","You cannot remove every page.":"คุณไม่สามารถลบทุกหน้าได้","Choose a second PDF file to compare.":"เลือกไฟล์ PDF ไฟล์ที่สองเพื่อเปรียบเทียบ","Enter watermark text.":"ป้อนข้อความลายน้ำ","Enter the name or signature text first.":"ป้อนชื่อหรือลายเซ็นก่อน","Enter the text to add to the first page.":"ป้อนข้อความที่จะเพิ่มในหน้าแรก","PDF comparison complete":"เปรียบเทียบ PDF เสร็จสมบูรณ์","Page counts: match":"จำนวนหน้าตรงกัน","Page counts: different":"จำนวนหน้าแตกต่างกัน","Your browser could not create an image canvas.":"เบราว์เซอร์ไม่สามารถสร้างพื้นที่ภาพได้","Could not create the PDF file.":"ไม่สามารถสร้างไฟล์ PDF ได้","Could not create the rotated PDF.":"ไม่สามารถสร้าง PDF ที่หมุนแล้วได้","Could not create the extracted PDF.":"ไม่สามารถสร้าง PDF ที่แยกแล้วได้","Could not create the organized PDF.":"ไม่สามารถสร้าง PDF ที่จัดเรียงแล้วได้","Could not create the flattened PDF.":"ไม่สามารถสร้าง PDF แบบแบนได้","Could not unlock this PDF. Check your password and try again.":"ไม่สามารถปลดล็อก PDF นี้ได้ ตรวจสอบรหัสผ่านแล้วลองอีกครั้ง","The protected PDF is empty or invalid.":"PDF ที่ป้องกันมีขนาดว่างเปล่าหรือไม่ถูกต้อง","The generated PDF is empty or invalid.":"PDF ที่สร้างขึ้นว่างเปล่าหรือไม่ถูกต้อง","The output is not a valid PDF file.":"ไฟล์ผลลัพธ์ไม่ใช่ PDF ที่ถูกต้อง","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"ยังไม่รองรับการปกปิดข้อมูลอย่างปลอดภัย การวาดกล่องสีดำไม่สามารถลบข้อความหรือข้อมูลที่ซ่อนอยู่อย่างถาวรได้"},"Türkçe":{"Extract selected pages into one PDF":"Seçilen sayfaları tek bir PDF'e çıkar","Each page as a separate PDF":"Her sayfayı ayrı bir PDF olarak kaydet","Split into groups of pages":"Sayfa gruplarına böl","Page numbers or ranges":"Sayfa numaraları veya aralıkları","Pages per PDF file":"PDF dosyası başına sayfa sayısı","Creating page previews...":"Sayfa önizlemeleri oluşturuluyor...","Drag and drop pages to change their order.":"Sıralarını değiştirmek için sayfaları sürükleyip bırakın.","Rotate page":"Sayfayı döndür","Delete page":"Sayfayı sil","Move page up":"Sayfayı yukarı taşı","Move page left":"Sayfayı sola taşı","Move page down":"Sayfayı aşağı taşı","Move page right":"Sayfayı sağa taşı","Password":"Parola","Confirm password":"Parolayı onayla","At least 6 characters":"En az 6 karakter","Enter password again":"Parolayı tekrar girin","PDF password":"PDF parolası","Enter your current PDF password":"Mevcut PDF parolanızı girin","Search PDF tools...":"PDF araçlarını ara...","Clear":"Temizle","Filter PDF tools":"PDF araçlarını filtrele","Choose language":"Dil seçin","Choose your language":"Dilinizi seçin","CONFIDENTIAL":"GİZLİ","Enter text":"Metin girin","Author name":"Yazar adı","Document title":"Belge başlığı","Text to add to first page":"İlk sayfaya eklenecek metin","Signature name or text":"İmza adı veya metni","Pages to remove (e.g. 2,4-5)":"Kaldırılacak sayfalar (örn. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Bu araç hazırlanıyor. İşlem özelliği hazır olduğunda burada görünecek.","Your browser could not create page previews.":"Tarayıcınız sayfa önizlemelerini oluşturamadı.","This PDF has no pages.":"Bu PDF'de sayfa yok.","No pages were selected.":"Hiçbir sayfa seçilmedi.","Enter page numbers, for example: 1,3,5-8.":"Sayfa numaralarını girin, örneğin: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Geçersiz sayfa aralığı. Örnek: 1,3,5-8.","You cannot remove every page.":"Tüm sayfaları kaldıramazsınız.","Choose a second PDF file to compare.":"Karşılaştırmak için ikinci bir PDF dosyası seçin.","Enter watermark text.":"Filigran metnini girin.","Enter the name or signature text first.":"Önce ad veya imza metnini girin.","Enter the text to add to the first page.":"İlk sayfaya eklenecek metni girin.","PDF comparison complete":"PDF karşılaştırması tamamlandı","Page counts: match":"Sayfa sayıları eşleşiyor","Page counts: different":"Sayfa sayıları farklı","Your browser could not create an image canvas.":"Tarayıcınız görüntü tuvali oluşturamadı.","Could not create the PDF file.":"PDF dosyası oluşturulamadı.","Could not create the rotated PDF.":"Döndürülmüş PDF oluşturulamadı.","Could not create the extracted PDF.":"Çıkarılan PDF oluşturulamadı.","Could not create the organized PDF.":"Düzenlenmiş PDF oluşturulamadı.","Could not create the flattened PDF.":"Düzleştirilmiş PDF oluşturulamadı.","Could not unlock this PDF. Check your password and try again.":"Bu PDF'nin kilidi açılamadı. Parolayı kontrol edip tekrar deneyin.","The protected PDF is empty or invalid.":"Korunan PDF boş veya geçersiz.","The generated PDF is empty or invalid.":"Oluşturulan PDF boş veya geçersiz.","The output is not a valid PDF file.":"Çıktı dosyası geçerli bir PDF değil.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Güvenli karartma henüz kullanılamıyor. Siyah kutular çizmek gizli metin veya verileri kalıcı olarak kaldırmaz."},"Українська":{"Extract selected pages into one PDF":"Витягти вибрані сторінки в один PDF","Each page as a separate PDF":"Кожну сторінку в окремий PDF","Split into groups of pages":"Розділити на групи сторінок","Page numbers or ranges":"Номери або діапазони сторінок","Pages per PDF file":"Сторінок в одному PDF-файлі","Creating page previews...":"Створення попереднього перегляду сторінок...","Drag and drop pages to change their order.":"Перетягніть сторінки, щоб змінити їхній порядок.","Rotate page":"Повернути сторінку","Delete page":"Видалити сторінку","Move page up":"Перемістити сторінку вгору","Move page left":"Перемістити сторінку ліворуч","Move page down":"Перемістити сторінку вниз","Move page right":"Перемістити сторінку праворуч","Password":"Пароль","Confirm password":"Підтвердьте пароль","At least 6 characters":"Щонайменше 6 символів","Enter password again":"Введіть пароль ще раз","PDF password":"Пароль PDF","Enter your current PDF password":"Введіть поточний пароль PDF","Search PDF tools...":"Пошук інструментів PDF...","Clear":"Очистити","Filter PDF tools":"Фільтрувати інструменти PDF","Choose language":"Вибрати мову","Choose your language":"Виберіть мову","CONFIDENTIAL":"КОНФІДЕНЦІЙНО","Enter text":"Введіть текст","Author name":"Ім'я автора","Document title":"Назва документа","Text to add to first page":"Текст для додавання на першу сторінку","Signature name or text":"Ім'я або текст підпису","Pages to remove (e.g. 2,4-5)":"Сторінки для видалення (наприклад, 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Цей інструмент готується. Він з'явиться тут, коли обробка буде готова.","Your browser could not create page previews.":"Браузер не зміг створити попередній перегляд сторінок.","This PDF has no pages.":"У цьому PDF немає сторінок.","No pages were selected.":"Сторінки не вибрано.","Enter page numbers, for example: 1,3,5-8.":"Введіть номери сторінок, наприклад: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Недійсний діапазон сторінок. Приклад: 1,3,5-8.","You cannot remove every page.":"Не можна видалити всі сторінки.","Choose a second PDF file to compare.":"Виберіть другий PDF-файл для порівняння.","Enter watermark text.":"Введіть текст водяного знака.","Enter the name or signature text first.":"Спочатку введіть ім'я або текст підпису.","Enter the text to add to the first page.":"Введіть текст для додавання на першу сторінку.","PDF comparison complete":"Порівняння PDF завершено","Page counts: match":"Кількість сторінок збігається","Page counts: different":"Кількість сторінок відрізняється","Your browser could not create an image canvas.":"Браузер не зміг створити полотно зображення.","Could not create the PDF file.":"Не вдалося створити PDF-файл.","Could not create the rotated PDF.":"Не вдалося створити повернутий PDF.","Could not create the extracted PDF.":"Не вдалося створити витягнутий PDF.","Could not create the organized PDF.":"Не вдалося створити впорядкований PDF.","Could not create the flattened PDF.":"Не вдалося створити сплощений PDF.","Could not unlock this PDF. Check your password and try again.":"Не вдалося розблокувати цей PDF. Перевірте пароль і повторіть спробу.","The protected PDF is empty or invalid.":"Захищений PDF порожній або недійсний.","The generated PDF is empty or invalid.":"Створений PDF порожній або недійсний.","The output is not a valid PDF file.":"Вихідний файл не є дійсним PDF.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Безпечне приховування ще недоступне. Чорні прямокутники не видаляють прихований текст або дані назавжди."},"Tiếng Việt":{"Extract selected pages into one PDF":"Trích xuất các trang đã chọn thành một PDF","Each page as a separate PDF":"Mỗi trang thành một PDF riêng","Split into groups of pages":"Chia thành các nhóm trang","Page numbers or ranges":"Số trang hoặc phạm vi trang","Pages per PDF file":"Số trang trong mỗi tệp PDF","Creating page previews...":"Đang tạo bản xem trước trang...","Drag and drop pages to change their order.":"Kéo và thả các trang để thay đổi thứ tự.","Rotate page":"Xoay trang","Delete page":"Xóa trang","Move page up":"Di chuyển trang lên trên","Move page left":"Di chuyển trang sang trái","Move page down":"Di chuyển trang xuống dưới","Move page right":"Di chuyển trang sang phải","Password":"Mật khẩu","Confirm password":"Xác nhận mật khẩu","At least 6 characters":"Ít nhất 6 ký tự","Enter password again":"Nhập lại mật khẩu","PDF password":"Mật khẩu PDF","Enter your current PDF password":"Nhập mật khẩu PDF hiện tại","Search PDF tools...":"Tìm kiếm công cụ PDF...","Clear":"Xóa","Filter PDF tools":"Lọc công cụ PDF","Choose language":"Chọn ngôn ngữ","Choose your language":"Chọn ngôn ngữ của bạn","CONFIDENTIAL":"BÍ MẬT","Enter text":"Nhập văn bản","Author name":"Tên tác giả","Document title":"Tiêu đề tài liệu","Text to add to first page":"Văn bản cần thêm vào trang đầu tiên","Signature name or text":"Tên hoặc nội dung chữ ký","Pages to remove (e.g. 2,4-5)":"Các trang cần xóa (ví dụ: 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Công cụ này đang được chuẩn bị và sẽ xuất hiện khi chức năng xử lý sẵn sàng.","Your browser could not create page previews.":"Trình duyệt không thể tạo bản xem trước trang.","This PDF has no pages.":"PDF này không có trang nào.","No pages were selected.":"Chưa chọn trang nào.","Enter page numbers, for example: 1,3,5-8.":"Nhập số trang, ví dụ: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Phạm vi trang không hợp lệ. Ví dụ: 1,3,5-8.","You cannot remove every page.":"Bạn không thể xóa tất cả các trang.","Choose a second PDF file to compare.":"Chọn tệp PDF thứ hai để so sánh.","Enter watermark text.":"Nhập nội dung hình mờ.","Enter the name or signature text first.":"Trước tiên hãy nhập tên hoặc nội dung chữ ký.","Enter the text to add to the first page.":"Nhập văn bản cần thêm vào trang đầu tiên.","PDF comparison complete":"Đã hoàn tất so sánh PDF","Page counts: match":"Số trang khớp nhau","Page counts: different":"Số trang khác nhau","Your browser could not create an image canvas.":"Trình duyệt không thể tạo vùng vẽ hình ảnh.","Could not create the PDF file.":"Không thể tạo tệp PDF.","Could not create the rotated PDF.":"Không thể tạo PDF đã xoay.","Could not create the extracted PDF.":"Không thể tạo PDF đã trích xuất.","Could not create the organized PDF.":"Không thể tạo PDF đã sắp xếp.","Could not create the flattened PDF.":"Không thể tạo PDF đã làm phẳng.","Could not unlock this PDF. Check your password and try again.":"Không thể mở khóa PDF này. Hãy kiểm tra mật khẩu và thử lại.","The protected PDF is empty or invalid.":"PDF được bảo vệ trống hoặc không hợp lệ.","The generated PDF is empty or invalid.":"PDF được tạo trống hoặc không hợp lệ.","The output is not a valid PDF file.":"Tệp đầu ra không phải PDF hợp lệ.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Tính năng biên tập che dữ liệu an toàn chưa khả dụng. Vẽ các ô đen không xóa vĩnh viễn văn bản hoặc dữ liệu ẩn."},"Kiswahili":{"Extract selected pages into one PDF":"Toa kurasa zilizochaguliwa ziwe PDF moja","Each page as a separate PDF":"Kila ukurasa uwe PDF tofauti","Split into groups of pages":"Gawa katika makundi ya kurasa","Page numbers or ranges":"Nambari au safu za kurasa","Pages per PDF file":"Kurasa kwa kila faili ya PDF","Creating page previews...":"Inaunda hakikisho la kurasa...","Drag and drop pages to change their order.":"Buruta na udondoshe kurasa ili kubadilisha mpangilio wake.","Rotate page":"Zungusha ukurasa","Delete page":"Futa ukurasa","Move page up":"Hamisha ukurasa juu","Move page left":"Hamisha ukurasa kushoto","Move page down":"Hamisha ukurasa chini","Move page right":"Hamisha ukurasa kulia","Password":"Nenosiri","Confirm password":"Thibitisha nenosiri","At least 6 characters":"Angalau herufi 6","Enter password again":"Ingiza nenosiri tena","PDF password":"Nenosiri la PDF","Enter your current PDF password":"Ingiza nenosiri la sasa la PDF","Search PDF tools...":"Tafuta zana za PDF...","Clear":"Futa","Filter PDF tools":"Chuja zana za PDF","Choose language":"Chagua lugha","Choose your language":"Chagua lugha yako","CONFIDENTIAL":"SIRI","Enter text":"Ingiza maandishi","Author name":"Jina la mwandishi","Document title":"Kichwa cha hati","Text to add to first page":"Maandishi ya kuongeza kwenye ukurasa wa kwanza","Signature name or text":"Jina au maandishi ya sahihi","Pages to remove (e.g. 2,4-5)":"Kurasa za kuondoa (mf. 2,4-5)","This tool is being prepared. It will appear here when processing is ready.":"Zana hii inaandaliwa na itaonekana hapa uchakataji utakapokuwa tayari.","Your browser could not create page previews.":"Kivinjari chako hakikuweza kuunda hakikisho la kurasa.","This PDF has no pages.":"PDF hii haina kurasa.","No pages were selected.":"Hakuna kurasa zilizochaguliwa.","Enter page numbers, for example: 1,3,5-8.":"Ingiza nambari za kurasa, kwa mfano: 1,3,5-8.","Invalid page range. Example: 1,3,5-8.":"Masafa ya kurasa si sahihi. Mfano: 1,3,5-8.","You cannot remove every page.":"Huwezi kuondoa kurasa zote.","Choose a second PDF file to compare.":"Chagua faili ya pili ya PDF ya kulinganisha.","Enter watermark text.":"Ingiza maandishi ya alama ya maji.","Enter the name or signature text first.":"Ingiza jina au maandishi ya sahihi kwanza.","Enter the text to add to the first page.":"Ingiza maandishi ya kuongeza kwenye ukurasa wa kwanza.","PDF comparison complete":"Ulinganisho wa PDF umekamilika","Page counts: match":"Idadi ya kurasa inalingana","Page counts: different":"Idadi ya kurasa ni tofauti","Your browser could not create an image canvas.":"Kivinjari chako hakikuweza kuunda turubai ya picha.","Could not create the PDF file.":"Imeshindwa kuunda faili ya PDF.","Could not create the rotated PDF.":"Imeshindwa kuunda PDF iliyozungushwa.","Could not create the extracted PDF.":"Imeshindwa kuunda PDF iliyotolewa.","Could not create the organized PDF.":"Imeshindwa kuunda PDF iliyopangwa.","Could not create the flattened PDF.":"Imeshindwa kuunda PDF iliyosawazishwa.","Could not unlock this PDF. Check your password and try again.":"Imeshindwa kufungua PDF hii. Angalia nenosiri na ujaribu tena.","The protected PDF is empty or invalid.":"PDF iliyolindwa ni tupu au si sahihi.","The generated PDF is empty or invalid.":"PDF iliyoundwa ni tupu au si sahihi.","The output is not a valid PDF file.":"Faili ya matokeo si PDF halali.","Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.":"Uondoaji salama wa taarifa bado haupatikani. Kuchora visanduku vyeusi hakuondoi kabisa maandishi au data iliyofichwa."}};
  // Complete the remaining static tool-page copy for every supported locale.
  const remainingToolUiKeys = [
    "Select two or more PDF files to combine them.",
    "Extract pages or divide your PDF into smaller files.",
    "Split PDF",
    "Drag pages to reorder them, rotate individual pages, or remove pages you do not need.",
    "Save Organized PDF",
    "Reduce PDF file size with safe document optimization. Embedded images are preserved without modification.",
    "Compress PDF",
    "Save selected pages from your PDF as a new PDF document.",
    "Try to rewrite a damaged PDF document and recover readable content.",
    "Recognize text in scanned PDF pages and download it as a text file.",
    "Convert PDF pages into images inside a new PDF document.",
    "Convert every page of your PDF into a high-quality JPG image.",
    "Convert JPG, JPEG and PNG images into one PDF file.",
    "Rotate all pages or selected pages in your PDF.",
    "Add a password to prevent unauthorized access to your PDF.",
    "Remove the password from your PDF using its current password.",
    "Choose a tool to get started, or search by name to find the right PDF task.",
    "All rights reserved."
  ];
  const remainingToolUiTranslations = {
    "Español": ["Selecciona dos o más archivos PDF para combinarlos.","Extrae páginas o divide tu PDF en archivos más pequeños.","Dividir PDF","Arrastra las páginas para cambiar su orden, girarlas individualmente o eliminar las que no necesites.","Guardar PDF organizado","Reduce el tamaño de tu PDF mediante una optimización segura. Las imágenes incrustadas se conservan sin modificaciones.","Comprimir PDF","Guarda las páginas seleccionadas de tu PDF en un nuevo documento PDF.","Intenta reconstruir un documento PDF dañado y recuperar su contenido legible.","Reconoce el texto de las páginas PDF escaneadas y descárgalo como archivo de texto.","Convierte las páginas PDF en imágenes dentro de un nuevo documento PDF.","Convierte todas las páginas de tu PDF en imágenes JPG de alta calidad.","Convierte imágenes JPG, JPEG y PNG en un único archivo PDF.","Gira todas las páginas o solo las páginas seleccionadas de tu PDF.","Añade una contraseña para impedir el acceso no autorizado a tu PDF.","Elimina la contraseña de tu PDF utilizando la contraseña actual.","Elige una herramienta para empezar o busca por nombre la función PDF que necesitas.","Todos los derechos reservados."],
    "Français": ["Sélectionnez au moins deux fichiers PDF à fusionner.","Extrayez des pages ou divisez votre PDF en plusieurs fichiers plus petits.","Diviser le PDF","Faites glisser les pages pour modifier leur ordre, les faire pivoter individuellement ou supprimer celles dont vous n’avez pas besoin.","Enregistrer le PDF organisé","Réduisez la taille de votre PDF grâce à une optimisation sécurisée. Les images intégrées sont conservées sans modification.","Compresser le PDF","Enregistrez les pages sélectionnées de votre PDF dans un nouveau document PDF.","Essayez de reconstruire un document PDF endommagé afin d’en récupérer le contenu lisible.","Reconnaissez le texte des pages PDF numérisées et téléchargez-le sous forme de fichier texte.","Convertissez les pages PDF en images dans un nouveau document PDF.","Convertissez chaque page de votre PDF en image JPG de haute qualité.","Convertissez des images JPG, JPEG et PNG en un seul fichier PDF.","Faites pivoter toutes les pages de votre PDF ou uniquement celles que vous sélectionnez.","Ajoutez un mot de passe pour empêcher tout accès non autorisé à votre PDF.","Supprimez le mot de passe de votre PDF à l’aide de son mot de passe actuel.","Choisissez un outil pour commencer ou recherchez par nom la fonction PDF souhaitée.","Tous droits réservés."],
    "Deutsch": ["Wähle mindestens zwei PDF-Dateien aus, um sie zusammenzuführen.","Extrahiere Seiten oder teile dein PDF in kleinere Dateien auf.","PDF teilen","Ziehe die Seiten, um ihre Reihenfolge zu ändern, einzelne Seiten zu drehen oder nicht benötigte Seiten zu entfernen.","Organisiertes PDF speichern","Verkleinere deine PDF-Datei durch sichere Dokumentoptimierung. Eingebettete Bilder bleiben unverändert erhalten.","PDF komprimieren","Speichere ausgewählte Seiten deines PDFs als neues PDF-Dokument.","Versuche, ein beschädigtes PDF-Dokument neu aufzubauen und lesbare Inhalte wiederherzustellen.","Erkenne Text auf gescannten PDF-Seiten und lade ihn als Textdatei herunter.","Wandle PDF-Seiten in Bilder innerhalb eines neuen PDF-Dokuments um.","Wandle jede Seite deines PDFs in ein hochwertiges JPG-Bild um.","Fasse JPG-, JPEG- und PNG-Bilder in einer PDF-Datei zusammen.","Drehe alle Seiten oder ausgewählte Seiten deines PDFs.","Füge ein Passwort hinzu, um unbefugten Zugriff auf dein PDF zu verhindern.","Entferne das Passwort deines PDFs mithilfe des aktuellen Passworts.","Wähle ein Werkzeug oder suche nach Namen, um die passende PDF-Funktion zu finden.","Alle Rechte vorbehalten."],
    "Italiano": ["Seleziona almeno due file PDF da unire.","Estrai le pagine o dividi il PDF in file più piccoli.","Dividi PDF","Trascina le pagine per riordinarle, ruotarle singolarmente o eliminare quelle che non ti servono.","Salva il PDF organizzato","Riduci le dimensioni del PDF grazie a un'ottimizzazione sicura. Le immagini incorporate vengono mantenute senza modifiche.","Comprimi PDF","Salva le pagine selezionate del PDF come nuovo documento PDF.","Prova a ricostruire un documento PDF danneggiato e a recuperarne il contenuto leggibile.","Riconosci il testo nelle pagine PDF scansionate e scaricalo come file di testo.","Converti le pagine PDF in immagini all'interno di un nuovo documento PDF.","Converti ogni pagina del PDF in un'immagine JPG di alta qualità.","Converti immagini JPG, JPEG e PNG in un unico file PDF.","Ruota tutte le pagine del PDF oppure solo quelle selezionate.","Aggiungi una password per impedire l'accesso non autorizzato al PDF.","Rimuovi la password dal PDF utilizzando quella attuale.","Scegli uno strumento per iniziare o cerca per nome la funzione PDF che ti serve.","Tutti i diritti riservati."],
    "Português": ["Selecione dois ou mais arquivos PDF para combiná-los.","Extraia páginas ou divida seu PDF em arquivos menores.","Dividir PDF","Arraste as páginas para reorganizá-las, girá-las individualmente ou remover as que não precisar.","Salvar PDF organizado","Reduza o tamanho do PDF com uma otimização segura. As imagens incorporadas são preservadas sem alterações.","Comprimir PDF","Salve as páginas selecionadas do seu PDF em um novo documento PDF.","Tente reconstruir um documento PDF danificado e recuperar seu conteúdo legível.","Reconheça o texto das páginas PDF digitalizadas e baixe-o como arquivo de texto.","Converta as páginas PDF em imagens dentro de um novo documento PDF.","Converta todas as páginas do seu PDF em imagens JPG de alta qualidade.","Converta imagens JPG, JPEG e PNG em um único arquivo PDF.","Gire todas as páginas do PDF ou apenas as páginas selecionadas.","Adicione uma senha para impedir o acesso não autorizado ao seu PDF.","Remova a senha do seu PDF usando a senha atual.","Escolha uma ferramenta para começar ou pesquise pelo nome da função PDF desejada.","Todos os direitos reservados."],
    "日本語": ["結合するPDFファイルを2つ以上選択してください。","ページを抽出するか、PDFを複数の小さなファイルに分割します。","PDFを分割","ページをドラッグして順序を変更したり、個別に回転したり、不要なページを削除したりできます。","整理したPDFを保存","安全な最適化処理でPDFのファイルサイズを縮小します。埋め込まれた画像は変更せずに保持されます。","PDFを圧縮","選択したページを新しいPDFファイルとして保存します。","破損したPDFを再構築し、読み取り可能な内容の復元を試みます。","スキャンされたPDFページの文字を認識し、テキストファイルとしてダウンロードします。","PDFの各ページを画像に変換し、新しいPDFファイルに保存します。","PDFのすべてのページを高画質のJPG画像に変換します。","JPG、JPEG、PNG画像を1つのPDFファイルにまとめます。","PDFのすべてのページ、または選択したページを回転します。","不正アクセスを防ぐためにPDFにパスワードを設定します。","現在のパスワードを使ってPDFのパスワードを解除します。","ツールを選択するか、名前で検索して目的のPDF作業を見つけてください。","無断転載・複製を禁じます。"],
    "Русский": ["Выберите два или более PDF-файла для объединения.","Извлеките страницы или разделите PDF на несколько файлов меньшего размера.","Разделить PDF","Перетаскивайте страницы, чтобы изменить их порядок, поворачивать отдельные страницы или удалять ненужные.","Сохранить упорядоченный PDF","Уменьшите размер PDF с помощью безопасной оптимизации документа. Встроенные изображения сохраняются без изменений.","Сжать PDF","Сохраните выбранные страницы PDF в виде нового PDF-документа.","Попробуйте восстановить повреждённый PDF-документ и вернуть доступ к читаемому содержимому.","Распознайте текст на отсканированных страницах PDF и скачайте его в виде текстового файла.","Преобразуйте страницы PDF в изображения внутри нового PDF-документа.","Преобразуйте каждую страницу PDF в изображение JPG высокого качества.","Объедините изображения JPG, JPEG и PNG в один PDF-файл.","Поворачивайте все страницы PDF или только выбранные.","Установите пароль, чтобы предотвратить несанкционированный доступ к PDF.","Снимите пароль с PDF, используя текущий пароль.","Выберите инструмент или найдите нужную функцию PDF с помощью поиска.","Все права защищены."],
    "한국어": ["병합할 PDF 파일을 두 개 이상 선택하세요.","페이지를 추출하거나 PDF를 여러 개의 작은 파일로 분할하세요.","PDF 분할","페이지를 드래그하여 순서를 변경하고, 개별 페이지를 회전하거나 필요 없는 페이지를 삭제하세요.","정리된 PDF 저장","안전한 문서 최적화를 통해 PDF 파일 크기를 줄이세요. 포함된 이미지는 변경 없이 그대로 유지됩니다.","PDF 압축","선택한 페이지를 새 PDF 문서로 저장하세요.","손상된 PDF 문서를 재구성하여 읽을 수 있는 내용을 복구해 보세요.","스캔된 PDF 페이지의 텍스트를 인식하고 텍스트 파일로 다운로드하세요.","PDF 페이지를 이미지로 변환하여 새 PDF 문서에 저장하세요.","PDF의 모든 페이지를 고화질 JPG 이미지로 변환하세요.","JPG, JPEG 및 PNG 이미지를 하나의 PDF 파일로 변환하세요.","PDF의 모든 페이지 또는 선택한 페이지만 회전하세요.","무단 접근을 방지하도록 PDF에 비밀번호를 설정하세요.","현재 비밀번호를 사용하여 PDF의 비밀번호를 해제하세요.","도구를 선택하거나 이름으로 검색하여 원하는 PDF 작업을 찾아보세요.","모든 권리 보유."],
    "中文 (简体)": ["选择两个或多个 PDF 文件进行合并。","提取 PDF 页面，或将 PDF 拆分为多个较小的文件。","拆分 PDF","拖动页面以调整顺序、单独旋转页面，或删除不需要的页面。","保存整理后的 PDF","通过安全的文档优化减小 PDF 文件大小。嵌入的图片将保持原样，不会被修改。","压缩 PDF","将选定的 PDF 页面保存为新的 PDF 文档。","尝试重建损坏的 PDF 文档，并恢复其中可读取的内容。","识别扫描版 PDF 页面中的文字，并将其下载为文本文件。","将 PDF 页面转换为图片，并保存到新的 PDF 文档中。","将 PDF 的每一页转换为高质量 JPG 图片。","将 JPG、JPEG 和 PNG 图片合并为一个 PDF 文件。","旋转 PDF 的所有页面或选定页面。","为 PDF 设置密码，防止未经授权的访问。","使用当前密码移除 PDF 的密码保护。","选择一个工具开始使用，或通过名称搜索所需的 PDF 功能。","版权所有。"],
    "中文 (繁體)": ["請選擇兩個或多個 PDF 檔案進行合併。","擷取 PDF 頁面，或將 PDF 分割成多個較小的檔案。","分割 PDF","拖曳頁面以調整順序、個別旋轉頁面，或移除不需要的頁面。","儲存整理後的 PDF","透過安全的文件最佳化功能縮小 PDF 檔案大小。內嵌圖片會保持原樣，不會受到修改。","壓縮 PDF","將選取的 PDF 頁面儲存為新的 PDF 文件。","嘗試重建損壞的 PDF 文件，並復原其中可讀取的內容。","辨識掃描 PDF 頁面中的文字，並下載為文字檔。","將 PDF 頁面轉換為圖片，並儲存至新的 PDF 文件中。","將 PDF 的每一頁轉換為高畫質 JPG 圖片。","將 JPG、JPEG 和 PNG 圖片合併為一個 PDF 檔案。","旋轉 PDF 的所有頁面或選取的頁面。","設定密碼以防止未經授權存取 PDF。","使用目前的密碼解除 PDF 的密碼保護。","選擇工具開始使用，或依名稱搜尋所需的 PDF 功能。","版權所有。"],
    "العربية": ["حدّد ملفي PDF أو أكثر لدمجهما.","استخرج صفحات أو قسّم ملف PDF إلى ملفات أصغر.","تقسيم PDF","اسحب الصفحات لتغيير ترتيبها، أو تدوير كل صفحة على حدة، أو حذف الصفحات التي لا تحتاج إليها.","حفظ ملف PDF المنظّم","قلّل حجم ملف PDF باستخدام تحسين آمن للمستند. تُحفظ الصور المضمّنة دون تعديل.","ضغط PDF","احفظ الصفحات المحددة من ملف PDF في مستند PDF جديد.","حاول إعادة بناء ملف PDF تالف واستعادة المحتوى القابل للقراءة.","تعرّف على النصوص في صفحات PDF الممسوحة ضوئياً ونزّلها كملف نصي.","حوّل صفحات PDF إلى صور داخل مستند PDF جديد.","حوّل كل صفحة من ملف PDF إلى صورة JPG عالية الجودة.","حوّل صور JPG وJPEG وPNG إلى ملف PDF واحد.","دوّر جميع صفحات ملف PDF أو الصفحات المحددة فقط.","أضف كلمة مرور لمنع الوصول غير المصرح به إلى ملف PDF.","أزل كلمة مرور ملف PDF باستخدام كلمة المرور الحالية.","اختر أداة للبدء، أو ابحث بالاسم للعثور على مهمة PDF المناسبة.","جميع الحقوق محفوظة."],
    "Български": ["Изберете два или повече PDF файла, за да ги обедините.","Извлечете страници или разделете PDF файла на по-малки файлове.","Разделяне на PDF","Плъзгайте страниците, за да променяте реда им, да завъртате отделни страници или да премахвате ненужните.","Запазване на подредения PDF","Намалете размера на PDF файла чрез безопасна оптимизация. Вградените изображения се запазват без промяна.","Компресиране на PDF","Запазете избраните страници от PDF файла като нов PDF документ.","Опитайте да възстановите повреден PDF документ и четимото му съдържание.","Разпознайте текста в сканираните PDF страници и го изтеглете като текстов файл.","Преобразувайте PDF страниците в изображения в нов PDF документ.","Преобразувайте всяка страница от PDF файла във висококачествено JPG изображение.","Обединете JPG, JPEG и PNG изображения в един PDF файл.","Завъртете всички или избрани страници в PDF файла.","Добавете парола, за да предотвратите неоторизиран достъп до PDF файла.","Премахнете паролата от PDF файла с помощта на текущата парола.","Изберете инструмент или потърсете по име желаната PDF функция.","Всички права запазени."],
    "Català": ["Selecciona dos o més fitxers PDF per combinar-los.","Extreu pàgines o divideix el PDF en fitxers més petits.","Divideix PDF","Arrossega les pàgines per canviar-ne l’ordre, girar-les individualment o eliminar les que no necessitis.","Desa el PDF organitzat","Redueix la mida del PDF amb una optimització segura del document. Les imatges incrustades es conserven sense modificacions.","Comprimeix PDF","Desa les pàgines seleccionades del PDF com a document PDF nou.","Intenta reconstruir un document PDF malmès i recuperar-ne el contingut llegible.","Reconeix el text de les pàgines PDF escanejades i descarrega’l com a fitxer de text.","Converteix les pàgines PDF en imatges dins d’un document PDF nou.","Converteix cada pàgina del PDF en una imatge JPG d’alta qualitat.","Converteix imatges JPG, JPEG i PNG en un únic fitxer PDF.","Gira totes les pàgines del PDF o només les que seleccionis.","Afegeix una contrasenya per impedir l’accés no autoritzat al PDF.","Elimina la contrasenya del PDF fent servir la contrasenya actual.","Tria una eina per començar o cerca per nom la funció PDF que necessites.","Tots els drets reservats."],
    "Nederlands": ["Selecteer twee of meer PDF-bestanden om ze samen te voegen.","Extraheer pagina's of splits je PDF op in kleinere bestanden.","PDF splitsen","Sleep pagina's om ze opnieuw te ordenen, afzonderlijke pagina's te draaien of pagina's te verwijderen die je niet nodig hebt.","Geordende PDF opslaan","Verklein je PDF-bestand met veilige documentoptimalisatie. Ingesloten afbeeldingen blijven ongewijzigd.","PDF comprimeren","Sla de geselecteerde pagina's uit je PDF op als een nieuw PDF-document.","Probeer een beschadigd PDF-document opnieuw op te bouwen en leesbare inhoud te herstellen.","Herken tekst in gescande PDF-pagina's en download deze als tekstbestand.","Zet PDF-pagina's om in afbeeldingen in een nieuw PDF-document.","Zet elke pagina van je PDF om in een JPG-afbeelding van hoge kwaliteit.","Zet JPG-, JPEG- en PNG-afbeeldingen om in één PDF-bestand.","Draai alle pagina's van je PDF of alleen de geselecteerde pagina's.","Voeg een wachtwoord toe om onbevoegde toegang tot je PDF te voorkomen.","Verwijder het wachtwoord van je PDF met het huidige wachtwoord.","Kies een tool om te beginnen of zoek op naam naar de juiste PDF-functie.","Alle rechten voorbehouden."],
    "Ελληνικά": ["Επιλέξτε δύο ή περισσότερα αρχεία PDF για να τα συγχωνεύσετε.","Εξαγάγετε σελίδες ή χωρίστε το PDF σας σε μικρότερα αρχεία.","Διαχωρισμός PDF","Σύρετε τις σελίδες για να αλλάξετε τη σειρά τους, να περιστρέψετε μεμονωμένες σελίδες ή να αφαιρέσετε όσες δεν χρειάζεστε.","Αποθήκευση οργανωμένου PDF","Μειώστε το μέγεθος του αρχείου PDF με ασφαλή βελτιστοποίηση. Οι ενσωματωμένες εικόνες διατηρούνται χωρίς αλλαγές.","Συμπίεση PDF","Αποθηκεύστε τις επιλεγμένες σελίδες του PDF σας ως νέο έγγραφο PDF.","Προσπαθήστε να ανακατασκευάσετε ένα κατεστραμμένο έγγραφο PDF και να ανακτήσετε το αναγνώσιμο περιεχόμενό του.","Αναγνωρίστε το κείμενο στις σαρωμένες σελίδες PDF και κατεβάστε το ως αρχείο κειμένου.","Μετατρέψτε τις σελίδες PDF σε εικόνες μέσα σε ένα νέο έγγραφο PDF.","Μετατρέψτε κάθε σελίδα του PDF σας σε εικόνα JPG υψηλής ποιότητας.","Μετατρέψτε εικόνες JPG, JPEG και PNG σε ένα ενιαίο αρχείο PDF.","Περιστρέψτε όλες τις σελίδες του PDF σας ή μόνο τις επιλεγμένες.","Προσθέστε κωδικό πρόσβασης για να αποτρέψετε τη μη εξουσιοδοτημένη πρόσβαση στο PDF σας.","Αφαιρέστε τον κωδικό πρόσβασης από το PDF σας χρησιμοποιώντας τον τρέχοντα κωδικό.","Επιλέξτε ένα εργαλείο για να ξεκινήσετε ή αναζητήστε με βάση το όνομα τη λειτουργία PDF που χρειάζεστε.","Με την επιφύλαξη παντός δικαιώματος."],
    "हिन्दी": ["उन्हें एक साथ जोड़ने के लिए दो या अधिक PDF फ़ाइलें चुनें।","PDF से पेज निकालें या उसे छोटी फ़ाइलों में बाँटें।","PDF विभाजित करें","पेजों का क्रम बदलने, अलग-अलग पेज घुमाने या अनावश्यक पेज हटाने के लिए उन्हें खींचें।","व्यवस्थित PDF सहेजें","सुरक्षित दस्तावेज़ ऑप्टिमाइज़ेशन की मदद से PDF फ़ाइल का आकार कम करें। एम्बेड किए गए चित्र बिना किसी बदलाव के सुरक्षित रहते हैं।","PDF संपीड़ित करें","PDF से चुने गए पेजों को एक नए PDF दस्तावेज़ के रूप में सहेजें।","क्षतिग्रस्त PDF दस्तावेज़ को दोबारा बनाने और उसमें से पढ़ने योग्य सामग्री पुनर्प्राप्त करने का प्रयास करें।","स्कैन किए गए PDF पेजों में टेक्स्ट पहचानें और उसे टेक्स्ट फ़ाइल के रूप में डाउनलोड करें।","PDF पेजों को चित्रों में बदलकर एक नए PDF दस्तावेज़ में सहेजें।","PDF के हर पेज को उच्च गुणवत्ता वाली JPG इमेज में बदलें।","JPG, JPEG और PNG इमेज को एक PDF फ़ाइल में बदलें।","PDF के सभी पेज या केवल चुने गए पेज घुमाएँ।","अनधिकृत पहुँच रोकने के लिए अपनी PDF में पासवर्ड जोड़ें।","मौजूदा पासवर्ड का उपयोग करके अपनी PDF से पासवर्ड हटाएँ।","शुरू करने के लिए कोई टूल चुनें या अपनी ज़रूरत का PDF टूल खोजने के लिए उसका नाम लिखें।","सर्वाधिकार सुरक्षित।"],
    "Bahasa Indonesia": ["Pilih dua file PDF atau lebih untuk menggabungkannya.","Ekstrak halaman atau bagi PDF Anda menjadi beberapa file yang lebih kecil.","Pisahkan PDF","Seret halaman untuk mengubah urutannya, memutar halaman tertentu, atau menghapus halaman yang tidak diperlukan.","Simpan PDF yang Telah Diatur","Kurangi ukuran file PDF dengan pengoptimalan dokumen yang aman. Gambar yang disematkan tetap dipertahankan tanpa perubahan.","Kompres PDF","Simpan halaman yang dipilih dari PDF Anda sebagai dokumen PDF baru.","Coba bangun ulang dokumen PDF yang rusak dan pulihkan konten yang masih dapat dibaca.","Kenali teks pada halaman PDF hasil pemindaian, lalu unduh sebagai file teks.","Ubah halaman PDF menjadi gambar dalam dokumen PDF baru.","Ubah setiap halaman PDF Anda menjadi gambar JPG berkualitas tinggi.","Gabungkan gambar JPG, JPEG, dan PNG menjadi satu file PDF.","Putar semua halaman PDF atau hanya halaman yang dipilih.","Tambahkan kata sandi untuk mencegah akses tanpa izin ke PDF Anda.","Hapus kata sandi PDF Anda menggunakan kata sandi yang saat ini berlaku.","Pilih alat untuk memulai atau cari berdasarkan nama untuk menemukan fitur PDF yang Anda butuhkan.","Hak cipta dilindungi undang-undang."],
    "Bahasa Melayu": ["Pilih dua atau lebih fail PDF untuk digabungkan.","Ekstrak halaman atau bahagikan PDF anda kepada beberapa fail yang lebih kecil.","Bahagikan PDF","Seret halaman untuk menyusun semula kedudukannya, memutarkan halaman tertentu atau membuang halaman yang tidak diperlukan.","Simpan PDF yang Telah Disusun","Kurangkan saiz fail PDF melalui pengoptimuman dokumen yang selamat. Imej terbenam dikekalkan tanpa sebarang perubahan.","Mampatkan PDF","Simpan halaman yang dipilih daripada PDF anda sebagai dokumen PDF baharu.","Cuba membina semula dokumen PDF yang rosak dan memulihkan kandungan yang boleh dibaca.","Kenal pasti teks pada halaman PDF yang diimbas dan muat turunnya sebagai fail teks.","Tukarkan halaman PDF kepada imej dalam dokumen PDF baharu.","Tukarkan setiap halaman PDF anda kepada imej JPG berkualiti tinggi.","Gabungkan imej JPG, JPEG dan PNG menjadi satu fail PDF.","Putarkan semua halaman PDF anda atau halaman yang dipilih sahaja.","Tambahkan kata laluan untuk menghalang akses tanpa kebenaran kepada PDF anda.","Buang kata laluan PDF anda menggunakan kata laluan semasa.","Pilih alat untuk bermula atau cari mengikut nama untuk menemukan fungsi PDF yang anda perlukan.","Hak cipta terpelihara."],
    "Polski": ["Wybierz co najmniej dwa pliki PDF, aby je połączyć.","Wyodrębnij strony lub podziel plik PDF na mniejsze pliki.","Podziel PDF","Przeciągaj strony, aby zmienić ich kolejność, obracać poszczególne strony lub usuwać te, których nie potrzebujesz.","Zapisz uporządkowany plik PDF","Zmniejsz rozmiar pliku PDF dzięki bezpiecznej optymalizacji dokumentu. Osadzone obrazy pozostają niezmienione.","Kompresuj PDF","Zapisz wybrane strony z pliku PDF jako nowy dokument PDF.","Spróbuj odbudować uszkodzony dokument PDF i odzyskać jego czytelną zawartość.","Rozpoznaj tekst na zeskanowanych stronach PDF i pobierz go jako plik tekstowy.","Przekształć strony PDF w obrazy i umieść je w nowym dokumencie PDF.","Przekształć każdą stronę pliku PDF w obraz JPG wysokiej jakości.","Połącz obrazy JPG, JPEG i PNG w jeden plik PDF.","Obróć wszystkie strony pliku PDF lub tylko wybrane strony.","Dodaj hasło, aby uniemożliwić nieuprawniony dostęp do pliku PDF.","Usuń hasło z pliku PDF, używając aktualnego hasła.","Wybierz narzędzie, aby rozpocząć, lub wyszukaj je po nazwie, aby znaleźć odpowiednią funkcję PDF.","Wszelkie prawa zastrzeżone."],
    "Svenska": ["Välj minst två PDF-filer som ska slås ihop.","Extrahera sidor eller dela upp PDF-filen i mindre filer.","Dela PDF","Dra sidorna för att ändra ordning, rotera enskilda sidor eller ta bort sidor du inte behöver.","Spara ordnad PDF","Minska PDF-filens storlek med säker dokumentoptimering. Inbäddade bilder bevaras utan ändringar.","Komprimera PDF","Spara valda sidor från PDF-filen som ett nytt PDF-dokument.","Försök återskapa ett skadat PDF-dokument och återställa läsbart innehåll.","Känn igen text i skannade PDF-sidor och ladda ner den som en textfil.","Omvandla PDF-sidor till bilder i ett nytt PDF-dokument.","Omvandla varje sida i PDF-filen till en JPG-bild av hög kvalitet.","Slå ihop JPG-, JPEG- och PNG-bilder till en PDF-fil.","Rotera alla sidor eller valda sidor i PDF-filen.","Lägg till ett lösenord för att förhindra obehörig åtkomst till PDF-filen.","Ta bort lösenordet från PDF-filen med det nuvarande lösenordet.","Välj ett verktyg för att komma igång eller sök efter namn för att hitta rätt PDF-funktion.","Med ensamrätt."],
    "ภาษาไทย": ["เลือกไฟล์ PDF อย่างน้อย 2 ไฟล์เพื่อรวมเป็นไฟล์เดียว","แยกหน้าหรือแบ่งไฟล์ PDF ของคุณออกเป็นไฟล์ขนาดเล็กหลายไฟล์","แบ่งไฟล์ PDF","ลากหน้าเพื่อเปลี่ยนลำดับ หมุนแต่ละหน้าตามต้องการ หรือลบหน้าที่ไม่ต้องการ","บันทึก PDF ที่จัดเรียงแล้ว","ลดขนาดไฟล์ PDF ด้วยการปรับแต่งเอกสารอย่างปลอดภัย โดยคงรูปภาพที่ฝังอยู่ในไฟล์ไว้โดยไม่เปลี่ยนแปลง","บีบอัด PDF","บันทึกหน้าที่เลือกจากไฟล์ PDF เป็นเอกสาร PDF ใหม่","ลองซ่อมแซมเอกสาร PDF ที่เสียหายและกู้คืนเนื้อหาที่สามารถอ่านได้","รู้จำข้อความจากหน้า PDF ที่สแกนไว้ แล้วดาวน์โหลดเป็นไฟล์ข้อความ","แปลงหน้า PDF เป็นรูปภาพและบันทึกไว้ในเอกสาร PDF ใหม่","แปลงทุกหน้าในไฟล์ PDF เป็นรูปภาพ JPG คุณภาพสูง","รวมรูปภาพ JPG, JPEG และ PNG ให้เป็นไฟล์ PDF เดียว","หมุนทุกหน้าหรือเฉพาะหน้าที่เลือกในไฟล์ PDF","เพิ่มรหัสผ่านเพื่อป้องกันการเข้าถึงไฟล์ PDF โดยไม่ได้รับอนุญาต","ลบรหัสผ่านออกจากไฟล์ PDF โดยใช้รหัสผ่านปัจจุบัน","เลือกเครื่องมือเพื่อเริ่มต้น หรือค้นหาตามชื่อเพื่อค้นหาฟังก์ชัน PDF ที่ต้องการ","สงวนลิขสิทธิ์"],
    "Türkçe": ["Birleştirmek için en az iki PDF dosyası seçin.","Sayfaları çıkarın veya PDF dosyanızı daha küçük dosyalara bölün.","PDF'yi Böl","Sayfaları yeniden sıralamak için sürükleyin, tek tek döndürün veya ihtiyacınız olmayan sayfaları kaldırın.","Düzenlenmiş PDF'yi Kaydet","Güvenli belge optimizasyonuyla PDF dosyasının boyutunu küçültün. Gömülü görseller değiştirilmeden korunur.","PDF'yi Sıkıştır","PDF dosyanızdan seçtiğiniz sayfaları yeni bir PDF belgesi olarak kaydedin.","Hasarlı bir PDF belgesini yeniden oluşturarak okunabilir içeriği kurtarmayı deneyin.","Taranmış PDF sayfalarındaki metni tanıyın ve metin dosyası olarak indirin.","PDF sayfalarını görsellere dönüştürerek yeni bir PDF belgesine aktarın.","PDF dosyanızın her sayfasını yüksek kaliteli bir JPG görseline dönüştürün.","JPG, JPEG ve PNG görsellerini tek bir PDF dosyasında birleştirin.","PDF dosyanızdaki tüm sayfaları veya seçtiğiniz sayfaları döndürün.","PDF dosyanıza yetkisiz erişimi önlemek için parola ekleyin.","Mevcut parolayı kullanarak PDF dosyanızın parola korumasını kaldırın.","Başlamak için bir araç seçin veya ihtiyacınız olan PDF aracını bulmak için adına göre arayın.","Tüm hakları saklıdır."],
    "Українська": ["Виберіть щонайменше два PDF-файли, щоб об’єднати їх.","Витягніть сторінки або розділіть PDF на кілька менших файлів.","Розділити PDF","Перетягуйте сторінки, щоб змінити їхній порядок, повертати окремі сторінки або видаляти непотрібні.","Зберегти впорядкований PDF","Зменште розмір PDF-файлу за допомогою безпечної оптимізації документа. Вбудовані зображення залишаються без змін.","Стиснути PDF","Збережіть вибрані сторінки PDF як новий PDF-документ.","Спробуйте відновити пошкоджений PDF-документ і повернути доступ до його вмісту, який можна прочитати.","Розпізнайте текст на відсканованих сторінках PDF і завантажте його як текстовий файл.","Перетворіть сторінки PDF на зображення та збережіть їх у новому PDF-документі.","Перетворіть кожну сторінку PDF на високоякісне зображення JPG.","Об’єднайте зображення JPG, JPEG і PNG в один PDF-файл.","Повертайте всі сторінки PDF або лише вибрані сторінки.","Додайте пароль, щоб запобігти несанкціонованому доступу до PDF.","Зніміть пароль із PDF, використовуючи поточний пароль.","Виберіть інструмент, щоб почати роботу, або знайдіть потрібну функцію PDF за назвою.","Усі права захищено."],
    "Tiếng Việt": ["Chọn ít nhất hai tệp PDF để gộp thành một tệp.","Trích xuất trang hoặc chia tệp PDF thành các tệp nhỏ hơn.","Tách PDF","Kéo các trang để sắp xếp lại thứ tự, xoay từng trang hoặc xóa những trang không cần thiết.","Lưu PDF đã sắp xếp","Giảm dung lượng tệp PDF bằng cách tối ưu hóa tài liệu an toàn. Hình ảnh được nhúng sẽ được giữ nguyên, không bị thay đổi.","Nén PDF","Lưu các trang đã chọn từ tệp PDF thành một tài liệu PDF mới.","Thử tái tạo tài liệu PDF bị hỏng và khôi phục nội dung có thể đọc được.","Nhận dạng văn bản trên các trang PDF đã quét và tải xuống dưới dạng tệp văn bản.","Chuyển các trang PDF thành hình ảnh và lưu trong một tài liệu PDF mới.","Chuyển từng trang PDF thành hình ảnh JPG chất lượng cao.","Gộp các hình ảnh JPG, JPEG và PNG thành một tệp PDF duy nhất.","Xoay tất cả các trang hoặc những trang được chọn trong tệp PDF.","Thêm mật khẩu để ngăn truy cập trái phép vào tệp PDF.","Xóa mật khẩu bảo vệ PDF bằng mật khẩu hiện tại.","Chọn một công cụ để bắt đầu hoặc tìm kiếm theo tên để tìm chức năng PDF phù hợp.","Bảo lưu mọi quyền."],
    "Kiswahili": ["Chagua faili mbili au zaidi za PDF ili kuziunganisha.","Toa kurasa au gawanya PDF yako katika faili ndogo zaidi.","Gawanya PDF","Buruta kurasa ili kupanga upya mpangilio wake, kuzungusha kurasa moja moja, au kuondoa kurasa usizohitaji.","Hifadhi PDF Iliyopangwa","Punguza ukubwa wa faili ya PDF kwa uboreshaji salama wa hati. Picha zilizopachikwa huhifadhiwa bila kubadilishwa.","Finyaza PDF","Hifadhi kurasa zilizochaguliwa kutoka PDF yako kama hati mpya ya PDF.","Jaribu kuunda upya hati ya PDF iliyoharibika na kurejesha maudhui yanayosomeka.","Tambua maandishi kwenye kurasa za PDF zilizochanganuliwa na uyapakue kama faili ya maandishi.","Badilisha kurasa za PDF kuwa picha ndani ya hati mpya ya PDF.","Badilisha kila ukurasa wa PDF yako kuwa picha ya JPG yenye ubora wa juu.","Unganisha picha za JPG, JPEG na PNG kuwa faili moja ya PDF.","Zungusha kurasa zote au kurasa zilizochaguliwa katika PDF yako.","Ongeza nenosiri ili kuzuia ufikiaji usioidhinishwa wa PDF yako.","Ondoa nenosiri la PDF yako kwa kutumia nenosiri la sasa.","Chagua zana ili kuanza, au tafuta kwa jina ili kupata kazi sahihi ya PDF.","Haki zote zimehifadhiwa."]
  };
  Object.entries(remainingToolUiTranslations).forEach(([language, values]) => {
    const dictionary = siteChromeTranslations[language] || (siteChromeTranslations[language] = {});
    remainingToolUiKeys.forEach((key, index) => { dictionary[key] = values[index]; });
  });

  // Use the established Arabic terminology for the password-removal tool.
  if (toolCatalogTranslations["العربية"]?.["Unlock PDF"]) {
    toolCatalogTranslations["العربية"]["Unlock PDF"][0] = "إلغاء قفل PDF";
  }

  const accessibilityUiKeys = [
    "Close language menu", "Select language", "Close menu",
    "Example: 1,3,5-8", "Original page", "Remove"
  ];
  const accessibilityUiTranslations = {
    "Español": ["Cerrar el menú de idiomas","Seleccionar idioma","Cerrar menú","Ejemplo: 1,3,5-8","Página original","Eliminar"],
    "Français": ["Fermer le menu des langues","Sélectionner la langue","Fermer le menu","Exemple : 1,3,5-8","Page d’origine","Supprimer"],
    "Deutsch": ["Sprachmenü schließen","Sprache auswählen","Menü schließen","Beispiel: 1,3,5-8","Originalseite","Entfernen"],
    "Italiano": ["Chiudi il menu delle lingue","Seleziona lingua","Chiudi menu","Esempio: 1,3,5-8","Pagina originale","Rimuovi"],
    "Português": ["Fechar o menu de idiomas","Selecionar idioma","Fechar menu","Exemplo: 1,3,5-8","Página original","Remover"],
    "العربية": ["إغلاق قائمة اللغات","اختيار اللغة","إغلاق القائمة","مثال: 1,3,5-8","الصفحة الأصلية","إزالة"],
    "日本語": ["言語メニューを閉じる","言語を選択","メニューを閉じる","例: 1,3,5-8","元のページ","削除"],
    "Русский": ["Закрыть меню языков","Выбрать язык","Закрыть меню","Пример: 1,3,5-8","Исходная страница","Удалить"],
    "한국어": ["언어 메뉴 닫기","언어 선택","메뉴 닫기","예: 1,3,5-8","원본 페이지","제거"],
    "中文 (简体)": ["关闭语言菜单","选择语言","关闭菜单","示例：1,3,5-8","原始页面","移除"],
    "中文 (繁體)": ["關閉語言選單","選擇語言","關閉選單","範例：1,3,5-8","原始頁面","移除"],
    "Български": ["Затвори менюто за езици","Избери език","Затвори менюто","Пример: 1,3,5-8","Оригинална страница","Премахни"],
    "Català": ["Tanca el menú d’idiomes","Selecciona l’idioma","Tanca el menú","Exemple: 1,3,5-8","Pàgina original","Elimina"],
    "Nederlands": ["Taalmenu sluiten","Taal selecteren","Menu sluiten","Voorbeeld: 1,3,5-8","Originele pagina","Verwijderen"],
    "Ελληνικά": ["Κλείσιμο μενού γλωσσών","Επιλογή γλώσσας","Κλείσιμο μενού","Παράδειγμα: 1,3,5-8","Αρχική σελίδα","Αφαίρεση"],
    "हिन्दी": ["भाषा मेनू बंद करें","भाषा चुनें","मेनू बंद करें","उदाहरण: 1,3,5-8","मूल पेज","हटाएँ"],
    "Bahasa Indonesia": ["Tutup menu bahasa","Pilih bahasa","Tutup menu","Contoh: 1,3,5-8","Halaman asli","Hapus"],
    "Bahasa Melayu": ["Tutup menu bahasa","Pilih bahasa","Tutup menu","Contoh: 1,3,5-8","Halaman asal","Buang"],
    "Polski": ["Zamknij menu języków","Wybierz język","Zamknij menu","Przykład: 1,3,5-8","Oryginalna strona","Usuń"],
    "Svenska": ["Stäng språkmenyn","Välj språk","Stäng menyn","Exempel: 1,3,5-8","Originalsida","Ta bort"],
    "ภาษาไทย": ["ปิดเมนูภาษา","เลือกภาษา","ปิดเมนู","ตัวอย่าง: 1,3,5-8","หน้าเดิม","นำออก"],
    "Türkçe": ["Dil menüsünü kapat","Dil seçin","Menüyü kapat","Örnek: 1,3,5-8","Orijinal sayfa","Kaldır"],
    "Українська": ["Закрити меню мов","Вибрати мову","Закрити меню","Приклад: 1,3,5-8","Оригінальна сторінка","Видалити"],
    "Tiếng Việt": ["Đóng menu ngôn ngữ","Chọn ngôn ngữ","Đóng menu","Ví dụ: 1,3,5-8","Trang gốc","Xóa"],
    "Kiswahili": ["Funga menyu ya lugha","Chagua lugha","Funga menyu","Mfano: 1,3,5-8","Ukurasa wa asili","Ondoa"]
  };
  Object.entries(accessibilityUiTranslations).forEach(([language, values]) => {
    const dictionary = siteChromeTranslations[language] || (siteChromeTranslations[language] = {});
    accessibilityUiKeys.forEach((key, index) => { dictionary[key] = values[index]; });
  });

  // Complete seven tool-form labels that were still missing from 20 locales.
  const remainingToolFormKeys = [
    "Pages to extract",
    "Enter page numbers or ranges separated by commas.",
    "Pages to rotate",
    "Rotation angle",
    "90° clockwise",
    "270° clockwise",
    "Choose Images"
  ];
  const remainingToolFormTranslations = {
    "العربية": ["الصفحات المراد استخراجها","أدخل أرقام الصفحات أو نطاقاتها مفصولة بفواصل.","الصفحات المراد تدويرها","زاوية التدوير","90° مع عقارب الساعة","270° مع عقارب الساعة","اختيار الصور"],
    "日本語": ["抽出するページ","ページ番号または範囲をカンマで区切って入力してください。","回転するページ","回転角度","時計回りに90°","時計回りに270°","画像を選択"],
    "Русский": ["Страницы для извлечения","Введите номера страниц или диапазоны через запятую.","Страницы для поворота","Угол поворота","90° по часовой стрелке","270° по часовой стрелке","Выбрать изображения"],
    "한국어": ["추출할 페이지","페이지 번호 또는 범위를 쉼표로 구분하여 입력하세요.","회전할 페이지","회전 각도","시계 방향 90°","시계 방향 270°","이미지 선택"],
    "中文 (简体)": ["要提取的页面","输入以逗号分隔的页码或页码范围。","要旋转的页面","旋转角度","顺时针旋转 90°","顺时针旋转 270°","选择图片"],
    "中文 (繁體)": ["要擷取的頁面","輸入以逗號分隔的頁碼或頁碼範圍。","要旋轉的頁面","旋轉角度","順時針旋轉 90°","順時針旋轉 270°","選擇圖片"],
    "Български": ["Страници за извличане","Въведете номера или диапазони на страници, разделени със запетаи.","Страници за завъртане","Ъгъл на завъртане","90° по часовниковата стрелка","270° по часовниковата стрелка","Изберете изображения"],
    "Català": ["Pàgines per extreure","Introdueix els números o intervals de pàgina separats per comes.","Pàgines per girar","Angle de gir","90° en sentit horari","270° en sentit horari","Selecciona imatges"],
    "Nederlands": ["Te extraheren pagina's","Voer paginanummers of paginabereiken in, gescheiden door komma's.","Te draaien pagina's","Draaihoek","90° met de klok mee","270° met de klok mee","Afbeeldingen kiezen"],
    "Ελληνικά": ["Σελίδες προς εξαγωγή","Εισαγάγετε αριθμούς ή εύρη σελίδων διαχωρισμένα με κόμμα.","Σελίδες προς περιστροφή","Γωνία περιστροφής","90° δεξιόστροφα","270° δεξιόστροφα","Επιλογή εικόνων"],
    "हिन्दी": ["निकालने के लिए पेज","कॉमा से अलग किए गए पेज नंबर या पेज रेंज दर्ज करें।","घुमाने के लिए पेज","घुमाने का कोण","90° दक्षिणावर्त","270° दक्षिणावर्त","इमेज चुनें"],
    "Bahasa Indonesia": ["Halaman yang diekstrak","Masukkan nomor atau rentang halaman yang dipisahkan dengan koma.","Halaman yang diputar","Sudut rotasi","90° searah jarum jam","270° searah jarum jam","Pilih Gambar"],
    "Bahasa Melayu": ["Halaman untuk diekstrak","Masukkan nombor atau julat halaman yang dipisahkan dengan koma.","Halaman untuk diputar","Sudut putaran","90° mengikut arah jam","270° mengikut arah jam","Pilih Imej"],
    "Polski": ["Strony do wyodrębnienia","Wpisz numery lub zakresy stron oddzielone przecinkami.","Strony do obrócenia","Kąt obrotu","90° zgodnie z ruchem wskazówek zegara","270° zgodnie z ruchem wskazówek zegara","Wybierz obrazy"],
    "Svenska": ["Sidor att extrahera","Ange sidnummer eller sidintervall separerade med kommatecken.","Sidor att rotera","Rotationsvinkel","90° medurs","270° medurs","Välj bilder"],
    "ภาษาไทย": ["หน้าที่ต้องการแยก","ป้อนหมายเลขหน้าหรือช่วงหน้าโดยคั่นด้วยเครื่องหมายจุลภาค","หน้าที่ต้องการหมุน","มุมการหมุน","หมุนตามเข็มนาฬิกา 90°","หมุนตามเข็มนาฬิกา 270°","เลือกรูปภาพ"],
    "Türkçe": ["Çıkarılacak sayfalar","Sayfa numaralarını veya aralıklarını virgülle ayırarak girin.","Döndürülecek sayfalar","Döndürme açısı","Saat yönünde 90°","Saat yönünde 270°","Görselleri Seç"],
    "Українська": ["Сторінки для вилучення","Введіть номери сторінок або діапазони, розділяючи їх комами.","Сторінки для повороту","Кут повороту","90° за годинниковою стрілкою","270° за годинниковою стрілкою","Вибрати зображення"],
    "Tiếng Việt": ["Các trang cần trích xuất","Nhập số trang hoặc phạm vi trang, cách nhau bằng dấu phẩy.","Các trang cần xoay","Góc xoay","90° theo chiều kim đồng hồ","270° theo chiều kim đồng hồ","Chọn hình ảnh"],
    "Kiswahili": ["Kurasa za kutoa","Weka nambari au safu za kurasa zikitenganishwa kwa koma.","Kurasa za kuzungusha","Pembe ya mzunguko","90° kisaa","270° kisaa","Chagua Picha"]
  };
  Object.entries(remainingToolFormTranslations).forEach(([language, values]) => {
    const dictionary = toolFormTranslations[language] || (toolFormTranslations[language] = {});
    remainingToolFormKeys.forEach((key, index) => { dictionary[key] = values[index]; });
  });

  // Translate remaining labels, helper copy, and accessibility text in tool panels.
  const remainingInterfaceKeys = [
    "Download JPG",
    "Download",
    "KivPDF benefits",
    "all or 1,3,5-8",
    "Choose PDF Files",
    "Your files are processed in your browser",
    "All levels preserve embedded image data without reducing image quality.",
    "Run OCR on every page, even when the PDF already contains selectable text. This may take longer.",
    "Font size",
    "Watermark text",
    "Page size",
    "Author (optional)",
    "Choose second PDF",
    "Enter \"all\" or page numbers such as 1,3,5-8."
  ];
  const remainingInterfaceTranslations = {
    "Español": ["Descargar JPG","Descargar","Ventajas de KivPDF","todos o 1,3,5-8","Elegir archivos PDF","Tus archivos se procesan en tu navegador","Todos los niveles conservan los datos de las imágenes incrustadas sin reducir su calidad.","Ejecuta OCR en todas las páginas, incluso si el PDF ya contiene texto seleccionable. Esto puede tardar más.","Tamaño de fuente","Texto de marca de agua","Tamaño de página","Autor (opcional)","Elegir segundo PDF","Introduce \"todos\" o números de página, por ejemplo: 1,3,5-8."],
    "Français": ["Télécharger le JPG","Télécharger","Avantages de KivPDF","toutes ou 1,3,5-8","Choisir des fichiers PDF","Vos fichiers sont traités dans votre navigateur","Tous les niveaux préservent les données des images intégrées sans réduire leur qualité.","Effectuez l’OCR sur chaque page, même si le PDF contient déjà du texte sélectionnable. Cela peut prendre plus de temps.","Taille de police","Texte du filigrane","Format de page","Auteur (facultatif)","Choisir un deuxième PDF","Saisissez « toutes » ou des numéros de page, par exemple : 1,3,5-8."],
    "Deutsch": ["JPG herunterladen","Herunterladen","Vorteile von KivPDF","alle oder 1,3,5-8","PDF-Dateien auswählen","Deine Dateien werden in deinem Browser verarbeitet","Alle Stufen erhalten eingebettete Bilddaten, ohne die Bildqualität zu verringern.","Führe OCR auf jeder Seite aus, auch wenn das PDF bereits auswählbaren Text enthält. Dies kann länger dauern.","Schriftgröße","Wasserzeichentext","Seitengröße","Autor (optional)","Zweites PDF auswählen","Gib „alle“ oder Seitenzahlen ein, zum Beispiel: 1,3,5-8."],
    "Italiano": ["Scarica JPG","Scarica","Vantaggi di KivPDF","tutte oppure 1,3,5-8","Seleziona file PDF","I tuoi file vengono elaborati nel browser","Tutti i livelli preservano i dati delle immagini incorporate senza ridurne la qualità.","Esegui l’OCR su ogni pagina, anche se il PDF contiene già testo selezionabile. L’operazione potrebbe richiedere più tempo.","Dimensione carattere","Testo della filigrana","Formato pagina","Autore (facoltativo)","Seleziona un secondo PDF","Inserisci \"tutte\" oppure i numeri di pagina, ad esempio: 1,3,5-8."],
    "Português": ["Baixar JPG","Baixar","Vantagens do KivPDF","todas ou 1,3,5-8","Selecionar arquivos PDF","Seus arquivos são processados no navegador","Todos os níveis preservam os dados das imagens incorporadas sem reduzir a qualidade delas.","Execute o OCR em todas as páginas, mesmo quando o PDF já contém texto selecionável. Isso pode levar mais tempo.","Tamanho da fonte","Texto da marca d’água","Tamanho da página","Autor (opcional)","Selecionar segundo PDF","Digite \"todas\" ou os números das páginas, por exemplo: 1,3,5-8."],
    "日本語": ["JPGをダウンロード","ダウンロード","KivPDFの特長","すべて、または 1,3,5-8","PDFファイルを選択","ファイルはブラウザー内で処理されます","どのレベルでも画像品質を低下させず、埋め込まれた画像データを保持します。","PDFに選択可能なテキストが含まれている場合でも、すべてのページでOCRを実行します。処理に時間がかかることがあります。","フォントサイズ","透かしのテキスト","ページサイズ","作成者（任意）","2つ目のPDFを選択","「すべて」またはページ番号を入力してください（例：1,3,5-8）。"],
    "Русский": ["Скачать JPG","Скачать","Преимущества KivPDF","все или 1,3,5-8","Выбрать PDF-файлы","Ваши файлы обрабатываются в браузере","Все уровни сохраняют встроенные данные изображений без снижения их качества.","Запустите OCR на каждой странице, даже если PDF уже содержит выделяемый текст. Это может занять больше времени.","Размер шрифта","Текст водяного знака","Размер страницы","Автор (необязательно)","Выбрать второй PDF","Введите «все» или номера страниц, например: 1,3,5-8."],
    "한국어": ["JPG 다운로드","다운로드","KivPDF의 장점","전체 또는 1,3,5-8","PDF 파일 선택","파일은 브라우저에서 처리됩니다","모든 단계에서 이미지 품질을 낮추지 않고 포함된 이미지 데이터를 보존합니다.","PDF에 선택 가능한 텍스트가 이미 있어도 모든 페이지에서 OCR을 실행합니다. 처리 시간이 더 오래 걸릴 수 있습니다.","글꼴 크기","워터마크 텍스트","페이지 크기","작성자(선택 사항)","두 번째 PDF 선택","전체 또는 페이지 번호를 입력하세요. 예: 1,3,5-8."],
    "中文 (简体)": ["下载 JPG","下载","KivPDF 的优势","全部或 1,3,5-8","选择 PDF 文件","文件会在浏览器中处理","所有级别都会保留嵌入图片的数据，不会降低图片质量。","即使 PDF 已包含可选择的文本，也会对每一页执行 OCR。这可能需要更长时间。","字体大小","水印文字","页面尺寸","作者（可选）","选择第二个 PDF","输入“全部”或页码，例如：1,3,5-8。"],
    "中文 (繁體)": ["下載 JPG","下載","KivPDF 的優點","全部或 1,3,5-8","選擇 PDF 檔案","檔案會在瀏覽器中處理","所有等級都會保留內嵌圖片資料，不會降低圖片品質。","即使 PDF 已包含可選取的文字，也會對每一頁執行 OCR。這可能需要較長時間。","字型大小","浮水印文字","頁面尺寸","作者（選填）","選擇第二個 PDF","輸入「全部」或頁碼，例如：1,3,5-8。"],
    "العربية": ["تنزيل JPG","تنزيل","مزايا KivPDF","الكل أو 1,3,5-8","اختيار ملفات PDF","تُعالَج ملفاتك في متصفحك","تحافظ جميع المستويات على بيانات الصور المضمّنة دون تقليل جودتها.","شغّل OCR على كل صفحة، حتى إذا كان ملف PDF يحتوي بالفعل على نص قابل للتحديد. قد يستغرق ذلك وقتاً أطول.","حجم الخط","نص العلامة المائية","حجم الصفحة","المؤلف (اختياري)","اختيار ملف PDF ثانٍ","أدخل «الكل» أو أرقام الصفحات، مثل: 1,3,5-8."],
    "Български": ["Изтегляне на JPG","Изтегляне","Предимства на KivPDF","всички или 1,3,5-8","Изберете PDF файлове","Файловете ви се обработват в браузъра","Всички нива запазват вградените данни на изображенията, без да намаляват качеството им.","Изпълнете OCR на всяка страница, дори ако PDF файлът вече съдържа избираем текст. Това може да отнеме повече време.","Размер на шрифта","Текст на водния знак","Размер на страницата","Автор (незадължително)","Изберете втори PDF файл","Въведете „всички“ или номера на страници, например: 1,3,5-8."],
    "Català": ["Baixa JPG","Baixa","Avantatges de KivPDF","totes o 1,3,5-8","Selecciona fitxers PDF","Els fitxers es processen al teu navegador","Tots els nivells conserven les dades de les imatges incrustades sense reduir-ne la qualitat.","Executa l’OCR a totes les pàgines, encara que el PDF ja contingui text seleccionable. Això pot trigar més.","Mida de la lletra","Text de la marca d’aigua","Mida de la pàgina","Autor (opcional)","Selecciona un segon PDF","Introdueix «totes» o números de pàgina, per exemple: 1,3,5-8."],
    "Nederlands": ["JPG downloaden","Downloaden","Voordelen van KivPDF","alle of 1,3,5-8","PDF-bestanden kiezen","Je bestanden worden in je browser verwerkt","Alle niveaus behouden ingesloten afbeeldingsgegevens zonder de beeldkwaliteit te verlagen.","Voer OCR uit op elke pagina, ook als de PDF al selecteerbare tekst bevat. Dit kan langer duren.","Tekengrootte","Watermerktekst","Paginaformaat","Auteur (optioneel)","Tweede PDF kiezen","Voer 'alle' of paginanummers in, bijvoorbeeld: 1,3,5-8."],
    "Ελληνικά": ["Λήψη JPG","Λήψη","Πλεονεκτήματα του KivPDF","όλες ή 1,3,5-8","Επιλογή αρχείων PDF","Τα αρχεία σας υποβάλλονται σε επεξεργασία στο πρόγραμμα περιήγησής σας","Όλα τα επίπεδα διατηρούν τα ενσωματωμένα δεδομένα εικόνας χωρίς να μειώνουν την ποιότητά της.","Εκτελέστε OCR σε κάθε σελίδα, ακόμη κι αν το PDF περιέχει ήδη επιλέξιμο κείμενο. Αυτό μπορεί να διαρκέσει περισσότερο.","Μέγεθος γραμματοσειράς","Κείμενο υδατογραφήματος","Μέγεθος σελίδας","Συγγραφέας (προαιρετικό)","Επιλογή δεύτερου PDF","Εισαγάγετε «όλες» ή αριθμούς σελίδων, για παράδειγμα: 1,3,5-8."],
    "हिन्दी": ["JPG डाउनलोड करें","डाउनलोड करें","KivPDF के लाभ","सभी या 1,3,5-8","PDF फ़ाइलें चुनें","आपकी फ़ाइलें आपके ब्राउज़र में प्रोसेस होती हैं","सभी स्तर एम्बेड किए गए चित्रों की गुणवत्ता घटाए बिना उनका डेटा सुरक्षित रखते हैं।","हर पेज पर OCR चलाएँ, भले ही PDF में पहले से चुना जा सकने वाला टेक्स्ट मौजूद हो। इसमें अधिक समय लग सकता है।","फ़ॉन्ट आकार","वॉटरमार्क टेक्स्ट","पेज का आकार","लेखक (वैकल्पिक)","दूसरी PDF चुनें","\"सभी\" या पेज नंबर दर्ज करें, उदाहरण: 1,3,5-8।"],
    "Bahasa Indonesia": ["Unduh JPG","Unduh","Keunggulan KivPDF","semua atau 1,3,5-8","Pilih File PDF","File Anda diproses di browser","Semua tingkat mempertahankan data gambar yang disematkan tanpa mengurangi kualitas gambar.","Jalankan OCR pada setiap halaman, meskipun PDF sudah berisi teks yang dapat dipilih. Proses ini mungkin memerlukan waktu lebih lama.","Ukuran Font","Teks Tanda Air","Ukuran Halaman","Penulis (opsional)","Pilih PDF Kedua","Masukkan \"semua\" atau nomor halaman, misalnya: 1,3,5-8."],
    "Bahasa Melayu": ["Muat Turun JPG","Muat Turun","Kelebihan KivPDF","semua atau 1,3,5-8","Pilih Fail PDF","Fail anda diproses dalam pelayar anda","Semua tahap mengekalkan data imej terbenam tanpa mengurangkan kualiti imej.","Jalankan OCR pada setiap halaman, walaupun PDF sudah mengandungi teks yang boleh dipilih. Proses ini mungkin mengambil masa lebih lama.","Saiz Fon","Teks Tera Air","Saiz Halaman","Pengarang (pilihan)","Pilih PDF Kedua","Masukkan \"semua\" atau nombor halaman, contohnya: 1,3,5-8."],
    "Polski": ["Pobierz JPG","Pobierz","Zalety KivPDF","wszystkie lub 1,3,5-8","Wybierz pliki PDF","Pliki są przetwarzane w przeglądarce","Wszystkie poziomy zachowują osadzone dane obrazów bez obniżania ich jakości.","Uruchom OCR na każdej stronie, nawet jeśli PDF zawiera już zaznaczalny tekst. Może to potrwać dłużej.","Rozmiar czcionki","Tekst znaku wodnego","Rozmiar strony","Autor (opcjonalnie)","Wybierz drugi plik PDF","Wpisz „wszystkie” lub numery stron, na przykład: 1,3,5-8."],
    "Svenska": ["Ladda ner JPG","Ladda ner","Fördelar med KivPDF","alla eller 1,3,5-8","Välj PDF-filer","Dina filer behandlas i webbläsaren","Alla nivåer bevarar inbäddade bilddata utan att försämra bildkvaliteten.","Kör OCR på varje sida, även om PDF-filen redan innehåller markerbar text. Det kan ta längre tid.","Teckenstorlek","Vattenstämpeltext","Sidstorlek","Författare (valfritt)","Välj en andra PDF","Ange ”alla” eller sidnummer, till exempel: 1,3,5-8."],
    "ภาษาไทย": ["ดาวน์โหลด JPG","ดาวน์โหลด","ข้อดีของ KivPDF","ทั้งหมด หรือ 1,3,5-8","เลือกไฟล์ PDF","ไฟล์ของคุณจะถูกประมวลผลภายในเบราว์เซอร์","ทุกระดับจะเก็บรักษาข้อมูลรูปภาพที่ฝังอยู่โดยไม่ลดคุณภาพของรูปภาพ","เรียกใช้ OCR กับทุกหน้า แม้ว่า PDF จะมีข้อความที่เลือกได้อยู่แล้ว ซึ่งอาจใช้เวลานานขึ้น","ขนาดตัวอักษร","ข้อความลายน้ำ","ขนาดหน้า","ผู้เขียน (ไม่บังคับ)","เลือกไฟล์ PDF ไฟล์ที่สอง","ป้อน «ทั้งหมด» หรือหมายเลขหน้า เช่น 1,3,5-8"],
    "Türkçe": ["JPG'yi İndir","İndir","KivPDF'nin Avantajları","tümü veya 1,3,5-8","PDF Dosyalarını Seç","Dosyalarınız tarayıcınızda işlenir","Tüm düzeyler, görüntü kalitesini düşürmeden gömülü görüntü verilerini korur.","PDF zaten seçilebilir metin içerse bile her sayfada OCR çalıştırın. Bu işlem daha uzun sürebilir.","Yazı tipi boyutu","Filigran metni","Sayfa boyutu","Yazar (isteğe bağlı)","İkinci PDF'yi Seç","\"tümü\" veya sayfa numaralarını girin; örneğin: 1,3,5-8."],
    "Українська": ["Завантажити JPG","Завантажити","Переваги KivPDF","усі або 1,3,5-8","Вибрати PDF-файли","Ваші файли обробляються у браузері","Усі рівні зберігають вбудовані дані зображень без зниження їхньої якості.","Запустіть OCR на кожній сторінці, навіть якщо PDF уже містить текст, який можна виділяти. Це може тривати довше.","Розмір шрифту","Текст водяного знака","Розмір сторінки","Автор (необов’язково)","Вибрати другий PDF","Введіть «усі» або номери сторінок, наприклад: 1,3,5-8."],
    "Tiếng Việt": ["Tải JPG xuống","Tải xuống","Ưu điểm của KivPDF","tất cả hoặc 1,3,5-8","Chọn tệp PDF","Tệp của bạn được xử lý ngay trong trình duyệt","Tất cả các mức đều giữ nguyên dữ liệu hình ảnh được nhúng mà không làm giảm chất lượng hình ảnh.","Chạy OCR trên mọi trang, ngay cả khi PDF đã có văn bản có thể chọn. Quá trình này có thể mất nhiều thời gian hơn.","Cỡ chữ","Văn bản hình mờ","Kích thước trang","Tác giả (không bắt buộc)","Chọn tệp PDF thứ hai","Nhập \"tất cả\" hoặc số trang, ví dụ: 1,3,5-8."],
    "Kiswahili": ["Pakua JPG","Pakua","Faida za KivPDF","zote au 1,3,5-8","Chagua Faili za PDF","Faili zako huchakatwa kwenye kivinjari chako","Viwango vyote huhifadhi data ya picha zilizopachikwa bila kupunguza ubora wa picha.","Endesha OCR kwenye kila ukurasa, hata kama PDF tayari ina maandishi yanayoweza kuchaguliwa. Hii inaweza kuchukua muda zaidi.","Ukubwa wa herufi","Maandishi ya alama ya maji","Ukubwa wa ukurasa","Mwandishi (si lazima)","Chagua PDF ya pili","Weka \"zote\" au nambari za kurasa, kwa mfano: 1,3,5-8."]
  };
  Object.entries(remainingInterfaceTranslations).forEach(([language, values]) => {
    const dictionary = siteChromeTranslations[language] || (siteChromeTranslations[language] = {});
    remainingInterfaceKeys.forEach((key, index) => { dictionary[key] = values[index]; });
  });

  const flatteningWarningKey = "Note: Flattening converts pages into images. Text will no longer be selectable, and interactive form fields will not remain editable.";
  const flatteningWarningTranslations = {
    "Español": "Nota: Al aplanar el PDF, las páginas se convierten en imágenes. Ya no podrás seleccionar el texto ni editar los campos interactivos de los formularios.",
    "Français": "Remarque : l’aplatissement convertit les pages en images. Le texte ne pourra plus être sélectionné et les champs de formulaire interactifs ne seront plus modifiables.",
    "Deutsch": "Hinweis: Beim Reduzieren werden die Seiten in Bilder umgewandelt. Der Text kann anschließend nicht mehr markiert und interaktive Formularfelder können nicht mehr bearbeitet werden.",
    "Italiano": "Nota: l’appiattimento converte le pagine in immagini. Il testo non sarà più selezionabile e i campi interattivi dei moduli non potranno più essere modificati.",
    "Português": "Nota: o achatamento converte as páginas em imagens. O texto não poderá mais ser selecionado e os campos interativos dos formulários não poderão ser editados.",
    "日本語": "注意：PDFをフラット化すると、ページは画像に変換されます。テキストを選択できなくなり、インタラクティブなフォームフィールドも編集できなくなります。",
    "Русский": "Примечание: при уплощении страницы преобразуются в изображения. Текст больше нельзя будет выделять, а интерактивные поля форм — редактировать.",
    "한국어": "참고: PDF를 평탄화하면 페이지가 이미지로 변환됩니다. 이후에는 텍스트를 선택할 수 없으며 대화형 양식 필드도 편집할 수 없습니다.",
    "中文 (简体)": "注意：扁平化会将页面转换为图片。之后将无法选择文本，也无法编辑交互式表单字段。",
    "中文 (繁體)": "注意：扁平化會將頁面轉換為圖片。之後將無法選取文字，也無法編輯互動式表單欄位。",
    "العربية": "ملاحظة: يؤدي تسطيح الملف إلى تحويل صفحاته إلى صور. بعد ذلك لن يكون النص قابلاً للتحديد، ولن تتمكن من تحرير حقول النماذج التفاعلية.",
    "Български": "Забележка: При сплескване страниците се преобразуват в изображения. След това текстът няма да може да се избира, а интерактивните полета на формулярите няма да могат да се редактират.",
    "Català": "Nota: en aplanar el PDF, les pàgines es converteixen en imatges. El text ja no es podrà seleccionar i els camps interactius dels formularis no es podran editar.",
    "Nederlands": "Let op: bij het afvlakken worden pagina's omgezet in afbeeldingen. De tekst kan daarna niet meer worden geselecteerd en interactieve formuliervelden kunnen niet meer worden bewerkt.",
    "Ελληνικά": "Σημείωση: Η ισοπέδωση μετατρέπει τις σελίδες σε εικόνες. Το κείμενο δεν θα μπορεί πλέον να επιλεγεί και τα διαδραστικά πεδία φορμών δεν θα μπορούν να επεξεργαστούν.",
    "हिन्दी": "ध्यान दें: PDF को फ़्लैटन करने पर पेज चित्रों में बदल जाते हैं। इसके बाद टेक्स्ट चुना नहीं जा सकेगा और इंटरैक्टिव फ़ॉर्म फ़ील्ड संपादित नहीं किए जा सकेंगे।",
    "Bahasa Indonesia": "Catatan: Perataan PDF mengubah halaman menjadi gambar. Setelah itu, teks tidak dapat dipilih dan kolom formulir interaktif tidak dapat diedit.",
    "Bahasa Melayu": "Nota: Perataan PDF menukarkan halaman kepada imej. Selepas itu, teks tidak boleh dipilih dan medan borang interaktif tidak boleh diedit.",
    "Polski": "Uwaga: Spłaszczanie przekształca strony w obrazy. Tekstu nie będzie już można zaznaczać, a interaktywnych pól formularzy nie będzie można edytować.",
    "Svenska": "Obs! När PDF-filen plattas till omvandlas sidorna till bilder. Texten kan inte längre markeras och interaktiva formulärfält kan inte redigeras.",
    "ภาษาไทย": "หมายเหตุ: การทำ PDF ให้แบนจะแปลงหน้าเอกสารเป็นรูปภาพ หลังจากนั้นจะไม่สามารถเลือกข้อความหรือแก้ไขช่องแบบฟอร์มแบบโต้ตอบได้",
    "Türkçe": "Not: PDF'yi düzleştirmek sayfaları görsellere dönüştürür. Bundan sonra metin seçilemez ve etkileşimli form alanları düzenlenemez.",
    "Українська": "Примітка: сплощення перетворює сторінки на зображення. Після цього текст не можна буде виділяти, а інтерактивні поля форм — редагувати.",
    "Tiếng Việt": "Lưu ý: Làm phẳng PDF sẽ chuyển các trang thành hình ảnh. Sau đó, bạn không thể chọn văn bản hoặc chỉnh sửa các trường biểu mẫu tương tác.",
    "Kiswahili": "Kumbuka: Kusawazisha PDF hubadilisha kurasa kuwa picha. Baada ya hapo, maandishi hayawezi kuchaguliwa na sehemu za fomu shirikishi haziwezi kuhaririwa."
  };
  Object.entries(flatteningWarningTranslations).forEach(([language, value]) => {
    const dictionary = siteChromeTranslations[language] || (siteChromeTranslations[language] = {});
    dictionary[flatteningWarningKey] = value;
  });

  const activeTranslations = { ...(translations[selectedLanguage] || {}), ...(siteChromeTranslations[selectedLanguage] || {}), ...(toolCategoryTranslations[selectedLanguage] || {}), ...(homepageChromeTranslations[selectedLanguage] || {}), ...(extraChromeTranslations[selectedLanguage] || {}), ...(toolStatusTranslations[selectedLanguage] || {}), ...(toolFormTranslations[selectedLanguage] || {}) };
  useEffect(() => {
    try { localStorage.setItem("kivpdf-language", selectedLanguage); } catch {}
    const localeByLanguage = {
      "English":"en","Español":"es","Français":"fr","Deutsch":"de","Italiano":"it",
      "Português":"pt","日本語":"ja","Русский":"ru","한국어":"ko",
      "中文 (简体)":"zh-CN","中文 (繁體)":"zh-TW","العربية":"ar",
      "Български":"bg","Català":"ca","Nederlands":"nl","Ελληνικά":"el",
      "हिन्दी":"hi","Bahasa Indonesia":"id","Bahasa Melayu":"ms","Polski":"pl",
      "Svenska":"sv","ภาษาไทย":"th","Türkçe":"tr","Українська":"uk",
      "Tiếng Việt":"vi","Kiswahili":"sw"
    };
    const rtl = selectedLanguage === "العربية";
    document.documentElement.lang = localeByLanguage[selectedLanguage] || "en";
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.dataset.kivpdfLanguage = selectedLanguage;

    const translate = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const current = node.nodeValue || "";
        if (node.__kivLastValue !== undefined && current !== node.__kivLastValue && current !== node.__kivOriginal) {
          node.__kivOriginal = current;
        }
        if (node.__kivOriginal == null) node.__kivOriginal = current;
        const original = node.__kivOriginal;
        const key = original.trim();
        let translated = activeTranslations[key];
        if (!translated && /^Processing page \d+\.\.\.$/.test(key)) {
          const pageNumber = key.match(/^Processing page (\d+)\.\.\.$/)?.[1];
          translated = activeTranslations["Processing page"] ? `${activeTranslations["Processing page"]} ${pageNumber}...` : undefined;
        }
        if (!translated) {
          const dynamicPatterns = {
            "Español": [
              [/^Merge error: (.*)$/, "Error al combinar: $1"],
              [/^Conversion error: (.*)$/, "Error de conversión: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Se procesaron $1 páginas."],
              [/^(\d+) files merged successfully\.$/, "Se combinaron correctamente $1 archivos."]
            ],
            "Français": [
              [/^Merge error: (.*)$/, "Erreur de fusion : $1"],
              [/^Conversion error: (.*)$/, "Erreur de conversion : $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 pages traitées."],
              [/^(\d+) files merged successfully\.$/, "$1 fichiers fusionnés avec succès."]
            ],
            "Deutsch": [
              [/^Merge error: (.*)$/, "Fehler beim Zusammenführen: $1"],
              [/^Conversion error: (.*)$/, "Konvertierungsfehler: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 Seiten verarbeitet."],
              [/^(\d+) files merged successfully\.$/, "$1 Dateien erfolgreich zusammengeführt."]
            ],
            "Italiano": [
              [/^Merge error: (.*)$/, "Errore di unione: $1"],
              [/^Conversion error: (.*)$/, "Errore di conversione: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 pagine elaborate."],
              [/^(\d+) files merged successfully\.$/, "$1 file uniti correttamente."]
            ],
            "Português": [
              [/^Merge error: (.*)$/, "Erro ao mesclar: $1"],
              [/^Conversion error: (.*)$/, "Erro de conversão: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 páginas processadas."],
              [/^(\d+) files merged successfully\.$/, "$1 arquivos mesclados com sucesso."]
            ],
            "日本語": [
              [/^Merge error: (.*)$/, "結合エラー: $1"],
              [/^Conversion error: (.*)$/, "変換エラー: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 ページを処理しました。"],
              [/^(\d+) files merged successfully\.$/, "$1 個のファイルを正常に結合しました。"]
            ],
            "Русский": [
              [/^Merge error: (.*)$/, "Ошибка объединения: $1"],
              [/^Conversion error: (.*)$/, "Ошибка конвертации: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Обработано страниц: $1."],
              [/^(\d+) files merged successfully\.$/, "Успешно объединено файлов: $1."]
            ],
            "한국어": [
              [/^Merge error: (.*)$/, "병합 오류: $1"],
              [/^Conversion error: (.*)$/, "변환 오류: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1페이지 처리됨."],
              [/^(\d+) files merged successfully\.$/, "파일 $1개를 성공적으로 병합했습니다."]
            ],
            "中文 (简体)": [
              [/^Merge error: (.*)$/, "合并错误：$1"],
              [/^Conversion error: (.*)$/, "转换错误：$1"],
              [/^Processed (\d+) page\(s\)\.$/, "已处理 $1 页。"],
              [/^(\d+) files merged successfully\.$/, "已成功合并 $1 个文件。"]
            ],
            "中文 (繁體)": [
              [/^Merge error: (.*)$/, "合併錯誤：$1"],
              [/^Conversion error: (.*)$/, "轉換錯誤：$1"],
              [/^Processed (\d+) page\(s\)\.$/, "已處理 $1 頁。"],
              [/^(\d+) files merged successfully\.$/, "已成功合併 $1 個檔案。"]
            ],
            "العربية": [
              [/^Merge error: (.*)$/, "خطأ في الدمج: $1"],
              [/^Conversion error: (.*)$/, "خطأ في التحويل: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "تمت معالجة $1 صفحة."],
              [/^(\d+) files merged successfully\.$/, "تم دمج $1 ملف بنجاح."]
            ],
            "Български": [
              [/^Merge error: (.*)$/, "Грешка при обединяване: $1"],
              [/^Conversion error: (.*)$/, "Грешка при конвертиране: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Обработени страници: $1."],
              [/^(\d+) files merged successfully\.$/, "Успешно обединени файлове: $1."]
            ],
            "Català": [
              [/^Merge error: (.*)$/, "Error en combinar: $1"],
              [/^Conversion error: (.*)$/, "Error de conversió: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "S'han processat $1 pàgines."],
              [/^(\d+) files merged successfully\.$/, "S'han combinat correctament $1 fitxers."]
            ],
            "Nederlands": [
              [/^Merge error: (.*)$/, "Fout bij samenvoegen: $1"],
              [/^Conversion error: (.*)$/, "Conversiefout: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 pagina's verwerkt."],
              [/^(\d+) files merged successfully\.$/, "$1 bestanden succesvol samengevoegd."]
            ],
            "Ελληνικά": [
              [/^Merge error: (.*)$/, "Σφάλμα συγχώνευσης: $1"],
              [/^Conversion error: (.*)$/, "Σφάλμα μετατροπής: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Υποβλήθηκαν σε επεξεργασία $1 σελίδες."],
              [/^(\d+) files merged successfully\.$/, "Συγχωνεύτηκαν με επιτυχία $1 αρχεία."]
            ],
            "हिन्दी": [
              [/^Merge error: (.*)$/, "मर्ज करने में त्रुटि: $1"],
              [/^Conversion error: (.*)$/, "कन्वर्ज़न त्रुटि: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 पेज प्रोसेस किए गए।"],
              [/^(\d+) files merged successfully\.$/, "$1 फ़ाइलें सफलतापूर्वक मर्ज की गईं।"]
            ],
            "Bahasa Indonesia": [
              [/^Merge error: (.*)$/, "Gagal menggabungkan: $1"],
              [/^Conversion error: (.*)$/, "Kesalahan konversi: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 halaman diproses."],
              [/^(\d+) files merged successfully\.$/, "$1 file berhasil digabungkan."]
            ],
            "Bahasa Melayu": [
              [/^Merge error: (.*)$/, "Ralat penggabungan: $1"],
              [/^Conversion error: (.*)$/, "Ralat penukaran: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 halaman diproses."],
              [/^(\d+) files merged successfully\.$/, "$1 fail berjaya digabungkan."]
            ],
            "Polski": [
              [/^Merge error: (.*)$/, "Błąd scalania: $1"],
              [/^Conversion error: (.*)$/, "Błąd konwersji: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Przetworzono $1 stron."],
              [/^(\d+) files merged successfully\.$/, "Pomyślnie scalono $1 plików."]
            ],
            "Svenska": [
              [/^Merge error: (.*)$/, "Fel vid sammanfogning: $1"],
              [/^Conversion error: (.*)$/, "Konverteringsfel: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 sidor har bearbetats."],
              [/^(\d+) files merged successfully\.$/, "$1 filer har slagits ihop."]
            ],
            "ภาษาไทย": [
              [/^Merge error: (.*)$/, "เกิดข้อผิดพลาดในการรวม: $1"],
              [/^Conversion error: (.*)$/, "เกิดข้อผิดพลาดในการแปลง: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "ประมวลผลแล้ว $1 หน้า"],
              [/^(\d+) files merged successfully\.$/, "รวมไฟล์ $1 ไฟล์เรียบร้อยแล้ว"]
            ],
            "Türkçe": [
              [/^Merge error: (.*)$/, "Birleştirme hatası: $1"],
              [/^Conversion error: (.*)$/, "Dönüştürme hatası: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "$1 sayfa işlendi."],
              [/^(\d+) files merged successfully\.$/, "$1 dosya başarıyla birleştirildi."]
            ],
            "Українська": [
              [/^Merge error: (.*)$/, "Помилка об'єднання: $1"],
              [/^Conversion error: (.*)$/, "Помилка конвертації: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Оброблено сторінок: $1."],
              [/^(\d+) files merged successfully\.$/, "Успішно об'єднано файлів: $1."]
            ],
            "Tiếng Việt": [
              [/^Merge error: (.*)$/, "Lỗi khi ghép: $1"],
              [/^Conversion error: (.*)$/, "Lỗi chuyển đổi: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Đã xử lý $1 trang."],
              [/^(\d+) files merged successfully\.$/, "Đã ghép thành công $1 tệp."]
            ],
            "Kiswahili": [
              [/^Merge error: (.*)$/, "Hitilafu ya kuunganisha: $1"],
              [/^Conversion error: (.*)$/, "Hitilafu ya kubadilisha: $1"],
              [/^Processed (\d+) page\(s\)\.$/, "Kurasa $1 zimechakatwa."],
              [/^(\d+) files merged successfully\.$/, "Faili $1 zimeunganishwa kwa mafanikio."]
            ],
          };
          for (const [pattern, template] of dynamicPatterns[selectedLanguage] || []) {
            const match = key.match(pattern);
            if (match) {
              translated = template.replace(/\$(\d+)/g, (_, index) => match[Number(index)] || "");
              break;
            }
          }
        }
        const start = original.match(/^\\s*/)?.[0] || "";
        const end = original.match(/\\s*$/)?.[0] || "";
        const nextValue = translated ? start + translated + end : original;
        if (current !== nextValue) node.nodeValue = nextValue;
        node.__kivLastValue = nextValue;
      });
      document.querySelectorAll("[placeholder],[title],[aria-label],[alt]").forEach(el => {
        ["placeholder", "title", "aria-label", "alt"].forEach(attr => {
          if (!el.hasAttribute(attr)) return;
          const dataKey = "kivOriginal" + attr.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase()).replace(/-/g, "");
          const lastKey = dataKey + "Last";
          const current = el.getAttribute(attr);
          if (el.dataset[lastKey] !== undefined && current !== el.dataset[lastKey] && current !== el.dataset[dataKey]) {
            el.dataset[dataKey] = current;
          }
          if (el.dataset[dataKey] == null) el.dataset[dataKey] = current;
          const original = el.dataset[dataKey];
          let translatedAttribute = activeTranslations[original];
          if (!translatedAttribute) {
            const removableFile = original.match(/^Remove (.+)$/);
            const originalPage = original.match(/^Original page (.+)$/);
            const rotatePage = original.match(/^Rotate page (.+)$/);
            const deletePage = original.match(/^Delete page (.+)$/);
            const movePage = original.match(/^Move page (\d+) (up|left|down|right)$/);
            if (removableFile && activeTranslations["Remove"]) {
              translatedAttribute = `${activeTranslations["Remove"]} ${removableFile[1]}`;
            } else if (originalPage && activeTranslations["Original page"]) {
              translatedAttribute = `${activeTranslations["Original page"]} ${originalPage[1]}`;
            } else if (rotatePage && activeTranslations["Rotate page"]) {
              translatedAttribute = `${activeTranslations["Rotate page"]} ${rotatePage[1]}`;
            } else if (deletePage && activeTranslations["Delete page"]) {
              translatedAttribute = `${activeTranslations["Delete page"]} ${deletePage[1]}`;
            } else if (movePage && activeTranslations[`Move page ${movePage[2]}`]) {
              translatedAttribute = `${activeTranslations[`Move page ${movePage[2]}`]} ${movePage[1]}`;
            }
          }
          const nextValue = translatedAttribute || original;
          if (current !== nextValue) el.setAttribute(attr, nextValue);
          el.dataset[lastKey] = nextValue;
        });
      });
    };
    translate();
    const observer = new MutationObserver(translate);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt"] });
    return () => observer.disconnect();
  }, [selectedLanguage]);

  const [splitFile, setSplitFile] = useState(null);
  const [splitMode, setSplitMode] = useState("extract");
  const [pageRanges, setPageRanges] = useState("1-3");
  const [pagesPerFile, setPagesPerFile] = useState(10);

  const [organizeFile, setOrganizeFile] = useState(null);
  const [organizePages, setOrganizePages] = useState([]);
  const [organizeResult, setOrganizeResult] = useState(null);
  const [organizeError, setOrganizeError] = useState("");
  const [organizeDraggedId, setOrganizeDraggedId] = useState(null);

  const [compressFile, setCompressFile] = useState(null);
  const [compressLevel, setCompressLevel] = useState("recommended");
  const [imageFile, setImageFile] = useState(null);
  const [imageResult, setImageResult] = useState(null);
  const [imageError, setImageError] = useState("");

  const [jpgFiles, setJpgFiles] = useState([]);
  const [jpgResult, setJpgResult] = useState(null);
  const [jpgError, setJpgError] = useState("");

  const [rotateFile, setRotateFile] = useState(null);
  const [rotateAngle, setRotateAngle] = useState(90);
  const [rotatePages, setRotatePages] = useState("all");
  const [rotateResult, setRotateResult] = useState(null);
  const [rotateError, setRotateError] = useState("");

  const [protectFile, setProtectFile] = useState(null);
  const [protectPassword, setProtectPassword] = useState("");
  const [protectConfirm, setProtectConfirm] = useState("");
  const [protectResult, setProtectResult] = useState(null);
  const [protectError, setProtectError] = useState("");

  const [unlockFile, setUnlockFile] = useState(null);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockResult, setUnlockResult] = useState(null);
  const [unlockError, setUnlockError] = useState("");

  // Extract Pages
  const [extractFile, setExtractFile] = useState(null);
  const [extractRanges, setExtractRanges] = useState("1-3");
  const [extractResult, setExtractResult] = useState(null);
  const [extractError, setExtractError] = useState("");

  // Repair PDF
  const [repairFile, setRepairFile] = useState(null);
  const [repairResult, setRepairResult] = useState(null);
  const [repairError, setRepairError] = useState("");

  // OCR PDF
  const [ocrFile, setOcrFile] = useState(null);
  const [ocrLanguage, setOcrLanguage] = useState("eng");
  const [ocrForce, setOcrForce] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [ocrError, setOcrError] = useState("");

  // Flatten PDF
  const [flattenFile, setFlattenFile] = useState(null);
  const [flattenResult, setFlattenResult] = useState(null);
  const [flattenError, setFlattenError] = useState("");

  const [loading, setLoading] = useState("");
  const [mergeResult, setMergeResult] = useState(null);
  const [splitResult, setSplitResult] = useState(null);
  const [compressResult, setCompressResult] = useState(null);
  const [mergeError, setMergeError] = useState("");
  const [splitError, setSplitError] = useState("");
  const [compressError, setCompressError] = useState("");

  function isPdf(file) {
    return file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
  }

  function addFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);
    const pdfFiles = selected.filter(isPdf);
    setFiles(current => [...current, ...pdfFiles]);
    setMergeResult(null);
    setMergeError(
      pdfFiles.length !== selected.length
        ? "Only PDF files are accepted."
        : ""
    );
  }

  function removeFile(index) {
    setFiles(current => current.filter((_, i) => i !== index));
    setMergeError("");
    setMergeResult(null);
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadSplitFile(file) {
    if (!file?.blob) return;
    downloadBlob(file.blob, file.name);
  }

  function tryAnother(type) {
    if (type === "merge") {
      setFiles([]);
      setMergeResult(null);
      setMergeError("");
    }
    if (type === "split") {
      setSplitFile(null);
      setSplitResult(null);
      setSplitError("");
    }
    if (type === "organize") {
      setOrganizeFile(null);
      setOrganizePages([]);
      setOrganizeDraggedId(null);
      setOrganizeResult(null);
      setOrganizeError("");
    }
    if (type === "compress") {
      setCompressFile(null);
      setCompressLevel("recommended");
      setCompressResult(null);
      setCompressError("");
    }
    if (type === "image") {
      setImageFile(null);
      setImageResult(null);
      setImageError("");
    }
    if (type === "jpg") {
      setJpgFiles([]);
      setJpgResult(null);
      setJpgError("");
    }
    if (type === "rotate") {
      setRotateFile(null);
      setRotateResult(null);
      setRotateError("");
      setRotatePages("all");
      setRotateAngle(90);
    }
    if (type === "protect") {
      setProtectFile(null);
      setProtectPassword("");
      setProtectConfirm("");
      setProtectResult(null);
      setProtectError("");
    }
    if (type === "unlock") {
      setUnlockFile(null);
      setUnlockPassword("");
      setUnlockResult(null);
      setUnlockError("");
    }
    if (type === "extract") {
      setExtractFile(null);
      setExtractRanges("1-3");
      setExtractResult(null);
      setExtractError("");
    }
    if (type === "repair") {
      setRepairFile(null);
      setRepairResult(null);
      setRepairError("");
    }
    if (type === "ocr") {
      setOcrFile(null);
      setOcrResult(null);
      setOcrError("");
      setOcrLanguage("eng");
      setOcrForce(false);
    }
    if (type === "flatten") {
      setFlattenFile(null);
      setFlattenResult(null);
      setFlattenError("");
    }
  }

  function ResultMessage({ result, error, onAnother }) {
    if (error) {
      return (
        <div role="alert" aria-live="polite" style={{
          marginTop: 22, padding: 16, color: "#b42318",
          background: "#fff1f1", border: "1px solid #ffd5d5",
          borderRadius: 10, textAlign: "start"
        }}>
          <strong>Something went wrong</strong>
          <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{error}</p>
        </div>
      );
    }

    if (!result) return null;

    return (
      <div role="status" aria-live="polite" style={{
        marginTop: 24, padding: 22, textAlign: "center",
        background: "#f5f5f5", border: "1px solid #e5e5e5",
        borderRadius: 14
      }}>
        <CheckCircle2 size={36} style={{ color: "#18864b" }} />
        <h3 style={{ margin: "10px 0 6px" }}>{result.title}</h3>
        <p style={{ margin: "0 0 16px" }}>{result.detail}</p>

        {result.type === "image" && result.images && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 14, margin: "20px 0"
          }}>
            {result.images.map(image => (
              <div key={image.name} style={{
                background: "#fff", border: "1px solid #e5e5e5",
                borderRadius: 10, padding: 10, minWidth: 0
              }}>
                <img src={image.url} alt={image.name} style={{
                  width: "100%", height: 180, objectFit: "contain",
                  display: "block", marginBottom: 10
                }} />
                <strong style={{
                  display: "block", fontSize: 13,
                  overflowWrap: "anywhere", marginBottom: 8
                }}>{image.name}</strong>
                <button type="button"
                  onClick={() => downloadBlob(image.blob, image.name)}
                  style={{
                    width: "100%", border: "1px solid #ddd",
                    background: "#fff", padding: 9,
                    borderRadius: 7, cursor: "pointer"
                  }}>
                  <Download size={14} /> Download JPG
                </button>
              </div>
            ))}
          </div>
        )}

        {result.type === "split" && result.files && (
          <div style={{
            textAlign: "start", margin: "20px 0",
            display: "grid", gap: 10
          }}>
            <h4 style={{ margin: "0 0 5px" }}>Your split files</h4>
            {result.files.map(file => (
              <div key={file.name} style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", gap: 12, padding: 12,
                background: "#fff", border: "1px solid #e5e5e5",
                borderRadius: 9
              }}>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", overflowWrap: "anywhere" }}>
                    {file.name}
                  </strong>
                  <small>{file.pages} page(s)</small>
                </div>
                <button type="button"
                  onClick={() => downloadSplitFile(file)}
                  style={{
                    border: "1px solid #ddd", background: "#fff",
                    padding: "9px 12px", borderRadius: 7,
                    cursor: "pointer", display: "flex",
                    alignItems: "center", gap: 5, flexShrink: 0
                  }}>
                  <Download size={15} /> Download
                </button>
              </div>
            ))}
          </div>
        )}

        {result.type === "compress" && result.compression && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 8, margin: "20px 0"
          }}>
            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>Before</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {(result.compression.originalSize / (1024 * 1024)).toFixed(2)} MB
              </strong>
            </div>
            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>After</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {(result.compression.newSize / (1024 * 1024)).toFixed(2)} MB
              </strong>
            </div>
            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>Saved</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {result.compression.reduced
                  ? `${(result.compression.saved / (1024 * 1024)).toFixed(2)} MB (${result.compression.percentage.toFixed(1)}%)`
                  : "0 MB (0%)"}
              </strong>
            </div>
          </div>
        )}

        {result.blob && (
          <button type="button" className="upload-button"
            onClick={() => downloadBlob(result.blob, result.filename)}
            style={{ border: 0, cursor: "pointer", margin: 6 }}>
            <Download size={16} /> {result.downloadLabel}
          </button>
        )}

        <button type="button" onClick={onAnother} style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: "13px 18px", margin: 6, border: "1px solid #ccc",
          borderRadius: 8, background: "#fff", color: "#171717",
          fontWeight: 700, cursor: "pointer"
        }}>
          <RefreshCw size={16} /> {result.anotherLabel}
        </button>
      </div>
    );
  }

  async function mergePDFs() {
    if (loading) return;
    if (files.length < 2) {
      setMergeError("Please select at least 2 PDF files.");
      setMergeResult(null);
      return;
    }

    setLoading("merge");
    setMergeError("");
    setMergeResult(null);
    let qpdf;
    const inputPaths = [];

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });

      for (let i = 0; i < files.length; i++) {
        const path = `/input_${i}.pdf`;
        qpdf.FS.writeFile(path, new Uint8Array(await files[i].arrayBuffer()));
        inputPaths.push(path);
      }

      const outputPath = "/KivPDF-Merged.pdf";
      const exitCode = qpdf.callMain([
        "--empty", "--pages", ...inputPaths, "--", outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(`QPDF failed with exit code ${exitCode}.`);
      }

      const output = qpdf.FS.readFile(outputPath);
      if (!output || output.length < 5) {
        throw new Error("The merged PDF is empty or invalid.");
      }

      setMergeResult({
        type: "merge",
        title: "PDFs have been merged!",
        detail: `${files.length} files merged successfully.`,
        blob: new Blob([output], { type: "application/pdf" }),
        filename: "KivPDF-Merged.pdf",
        downloadLabel: "Download merged PDF",
        anotherLabel: "Merge another PDF"
      });
    } catch (err) {
      console.error("QPDF merge error:", err);
      setMergeError("Merge error: " + (err.message || "Unknown error"));
    } finally {
      if (qpdf) {
        for (const path of [...inputPaths, "/KivPDF-Merged.pdf"]) {
          try { qpdf.FS.unlink(path); } catch {}
        }
      }
      setLoading("");
    }
  }

  async function compressPDF() {
    if (loading) return;
    if (!compressFile) {
      setCompressError("Please select a PDF file first.");
      return;
    }

    setLoading("compress");
    setCompressError("");
    setCompressResult(null);
    let qpdf;
    const inputPath = "/KivPDF-compress-input.pdf";
    const outputPath = "/KivPDF-compressed.pdf";

    try {
      const originalBytes = new Uint8Array(await compressFile.arrayBuffer());
      qpdf = await createModule({ locateFile: () => wasmUrl });
      qpdf.FS.writeFile(inputPath, originalBytes);

      // All presets are lossless: image streams are not downsampled or re-encoded.
      const levelOptions = {
        low: ["--recompress-flate", "--compression-level=1", "--object-streams=preserve"],
        recommended: ["--recompress-flate", "--compression-level=6", "--object-streams=generate"],
        high: ["--recompress-flate", "--compression-level=9", "--object-streams=generate"]
      };
      const exitCode = qpdf.callMain([
        ...levelOptions[compressLevel],
        inputPath,
        outputPath
      ]);
      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(`QPDF compression failed with exit code ${exitCode}.`);
      }

      const outputBytes = qpdf.FS.readFile(outputPath);
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("The generated PDF is empty or invalid.");
      }

      const originalSize = originalBytes.length;
      const newSize = outputBytes.length;
      const saved = Math.max(0, originalSize - newSize);
      const percentage = originalSize > 0 ? (saved / originalSize) * 100 : 0;
      const reduced = newSize < originalSize;

      setCompressResult({
        type: "compress",
        title: reduced ? "PDF has been compressed!" : "Your PDF is already optimized",
        detail: reduced
          ? "Your compressed PDF is ready to download. Embedded images were preserved without re-encoding."
          : "This setting did not make the file smaller. Try another compression level.",
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: compressFile.name.replace(/\.pdf$/i, "-compressed.pdf"),
        downloadLabel: "Download compressed PDF",
        anotherLabel: "Compress another PDF",
        compression: { originalSize, newSize, saved, percentage, reduced, level: compressLevel }
      });
    } catch (err) {
      console.error("PDF compression error:", err);
      setCompressError("Compression error: " + (err.message || "Unknown error"));
    } finally {
      if (qpdf) {
        for (const path of [inputPath, outputPath]) {
          try { qpdf.FS.unlink(path); } catch {}
        }
      }
      setLoading("");
    }
  }

  function selectCompressFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setCompressFile(file || null);
    setCompressLevel("recommended");
    setCompressResult(null);
    setCompressError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }
    function parsePageRanges(value, totalPages) {
    const pages = new Set();
    const parts = value.split(",").map(part => part.trim());

    if (!value.trim() || parts.some(part => !part)) {
      throw new Error("Enter page numbers, for example: 1,3,5-8.");
    }

    for (const part of parts) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error("Invalid page range. Example: 1,3,5-8.");

      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;

      if (start < 1 || end < start || end > totalPages) {
        throw new Error(`Page range ${part} is invalid. This PDF has ${totalPages} pages.`);
      }

      for (let page = start; page <= end; page++) pages.add(page);
    }

    return Array.from(pages).sort((a, b) => a - b);
  }

  async function splitPDF() {
    if (loading) return;
    if (!splitFile) {
      setSplitError("Please select a PDF file first.");
      return;
    }

    setLoading("split");
    setSplitError("");
    setSplitResult(null);

    try {
      const sourcePdf = await PDFDocument.load(
        new Uint8Array(await splitFile.arrayBuffer())
      );
      const totalPages = sourcePdf.getPageCount();
      if (!totalPages) throw new Error("This PDF has no pages.");

      let groups = [];

      if (splitMode === "extract") {
        groups = [parsePageRanges(pageRanges, totalPages)];
      } else if (splitMode === "single") {
        groups = Array.from({ length: totalPages }, (_, index) => [index + 1]);
      } else if (splitMode === "chunks") {
        const size = Number(pagesPerFile);
        if (!Number.isInteger(size) || size < 1 || size > totalPages) {
          throw new Error(`Enter a number between 1 and ${totalPages}.`);
        }

        for (let i = 1; i <= totalPages; i += size) {
          const group = [];
          for (let j = i; j < Math.min(i + size, totalPages + 1); j++) {
            group.push(j);
          }
          groups.push(group);
        }
      } else {
        throw new Error("Please select a valid split method.");
      }

      if (!groups.length) throw new Error("No pages were selected.");

      const zip = new JSZip();
      const baseName = splitFile.name.replace(/\.pdf$/i, "");
      const outputFiles = [];

      for (let i = 0; i < groups.length; i++) {
        const newPdf = await PDFDocument.create();
        const copiedPages = await newPdf.copyPages(
          sourcePdf, groups[i].map(page => page - 1)
        );
        copiedPages.forEach(page => newPdf.addPage(page));

        const outputBytes = await newPdf.save();
        if (!outputBytes || outputBytes.length < 5) {
          throw new Error(`Could not create PDF file ${i + 1}.`);
        }

        const fileName = splitMode === "extract"
          ? `${baseName}-extracted.pdf`
          : splitMode === "single"
            ? `${baseName}-page-${i + 1}.pdf`
            : `${baseName}-part-${i + 1}.pdf`;

        const blob = new Blob([outputBytes], { type: "application/pdf" });
        zip.file(fileName, outputBytes);
        outputFiles.push({ name: fileName, pages: groups[i].length, blob });
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 3 }
      });

      setSplitResult({
        type: "split",
        title: "PDF has been split!",
        detail: `${outputFiles.length} files created successfully.`,
        blob: zipBlob,
        filename: `${baseName}-split.zip`,
        downloadLabel: "Download split PDFs",
        anotherLabel: "Split another PDF",
        files: outputFiles
      });
    } catch (err) {
      console.error("PDF split error:", err);
      setSplitError("Split error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  function selectSplitFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setSplitFile(file || null);
    setSplitResult(null);
    setSplitError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function selectOrganizeFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setOrganizeFile(file || null);
    setOrganizePages([]);
    setOrganizeResult(null);
    setOrganizeError("");

    if (!file && selectedFiles?.length) {
      setOrganizeError("Please select a valid PDF file.");
      return;
    }
    if (!file) return;

    setLoading("organize-preview");
    let pdf;

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const pages = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.42 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) throw new Error("Your browser could not create page previews.");

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({ canvasContext: context, viewport }).promise;

        pages.push({
          id: pageNumber,
          rotation: 0,
          thumbnail: canvas.toDataURL("image/jpeg", 0.78)
        });

        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }

      setOrganizePages(pages);
    } catch (err) {
      console.error("PDF preview error:", err);
      setOrganizeError(
        "Could not create page previews. " + (err.message || "Please try another PDF.")
      );
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }

  function removeOrganizePage(pageId) {
    setOrganizePages(current => current.filter(page => page.id !== pageId));
    setOrganizeResult(null);
    setOrganizeError("");
  }

  function rotateOrganizePage(pageId) {
    setOrganizePages(current => current.map(page =>
      page.id === pageId
        ? { ...page, rotation: (page.rotation + 90) % 360 }
        : page
    ));
    setOrganizeResult(null);
  }

  function moveOrganizePage(targetId) {
    if (organizeDraggedId === null || organizeDraggedId === targetId) {
      setOrganizeDraggedId(null);
      return;
    }

    setOrganizePages(current => {
      const updated = [...current];
      const fromIndex = updated.findIndex(page => page.id === organizeDraggedId);
      const toIndex = updated.findIndex(page => page.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return current;

      const [movedPage] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, movedPage);
      return updated;
    });

    setOrganizeDraggedId(null);
    setOrganizeResult(null);
  }

  function moveOrganizePageByStep(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= organizePages.length) return;
    setOrganizePages(current => {
      const updated = [...current];
      [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
      return updated;
    });
    setOrganizeResult(null);
    setOrganizeError("");
  }

  async function organizePDF() {
    if (loading) return;
    if (!organizeFile) {
      setOrganizeError("Please select a PDF file first.");
      return;
    }
    if (!organizePages.length) {
      setOrganizeError("Keep at least one page in your PDF.");
      return;
    }

    setLoading("organize");
    setOrganizeError("");
    setOrganizeResult(null);

    try {
      const bytes = new Uint8Array(await organizeFile.arrayBuffer());
      const sourcePdf = await PDFDocument.load(bytes);
      const outputPdf = await PDFDocument.create();
      const copiedPages = await outputPdf.copyPages(
        sourcePdf, organizePages.map(page => page.id - 1)
      );

      copiedPages.forEach((page, index) => {
        const rotation = organizePages[index].rotation;
        const currentAngle = page.getRotation().angle;
        page.setRotation(degrees((currentAngle + rotation) % 360));
        outputPdf.addPage(page);
      });

      const outputBytes = await outputPdf.save();
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the organized PDF.");
      }

      setOrganizeResult({
        title: "PDF pages organized successfully!",
        detail: `${organizePages.length} page(s) saved in your selected order.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: organizeFile.name.replace(/\.pdf$/i, "-organized.pdf"),
        downloadLabel: "Download organized PDF",
        anotherLabel: "Organize another PDF"
      });
    } catch (err) {
      console.error("PDF organization error:", err);
      setOrganizeError("Organization error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  function selectImagePdf(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setImageFile(file || null);
    setImageResult(null);
    setImageError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function convertPdfToJpg() {
    if (loading) return;
    if (!imageFile) {
      setImageError("Please select a PDF file first.");
      return;
    }

    setLoading("image");
    setImageError("");
    setImageResult(null);
    let pdf;

    try {
      const bytes = new Uint8Array(await imageFile.arrayBuffer());
      pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const zip = new JSZip();
      const images = [];
      const baseName = imageFile.name.replace(/\.pdf$/i, "");

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.6 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) throw new Error("Your browser could not create an image canvas.");

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({ canvasContext: context, viewport }).promise;

        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            result => result
              ? resolve(result)
              : reject(new Error("Could not create JPG image.")),
            "image/jpeg",
            0.90
          );
        });

        const fileName = `${baseName}-page-${pageNumber}.jpg`;
        const url = URL.createObjectURL(blob);
        zip.file(fileName, blob);
        images.push({ name: fileName, blob, url });

        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 3 }
      });

      setImageResult({
        type: "image",
        title: "PDF converted to JPG!",
        detail: `${images.length} JPG image(s) created successfully.`,
        blob: zipBlob,
        filename: `${baseName}-images.zip`,
        downloadLabel: "Download all JPG images (ZIP)",
        anotherLabel: "Convert another PDF",
        images
      });
    } catch (err) {
      console.error("PDF to JPG error:", err);
      setImageError("Conversion error: " + (err.message || "Could not convert this PDF."));
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }

  function selectJpgFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);
    const validFiles = selected.filter(file => {
      const name = file.name.toLowerCase();
      return ["image/jpeg", "image/png"].includes(file.type) ||
        /\.(jpe?g|png)$/.test(name);
    });

    setJpgFiles(current => [...current, ...validFiles]);
    setJpgResult(null);
    setJpgError(
      validFiles.length !== selected.length
        ? "Only JPG, JPEG and PNG images are accepted."
        : ""
    );
  }

  function removeJpgFile(index) {
    setJpgFiles(current => current.filter((_, i) => i !== index));
    setJpgResult(null);
    setJpgError("");
  }

  async function convertJpgToPdf() {
    if (loading) return;
    if (!jpgFiles.length) {
      setJpgError("Please select at least one image.");
      return;
    }

    setLoading("jpg");
    setJpgError("");
    setJpgResult(null);

    try {
      const pdf = await PDFDocument.create();

      for (const file of jpgFiles) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const name = file.name.toLowerCase();
        const embeddedImage =
          name.endsWith(".png") || file.type === "image/png"
            ? await pdf.embedPng(bytes)
            : await pdf.embedJpg(bytes);

        const page = pdf.addPage([embeddedImage.width, embeddedImage.height]);
        page.drawImage(embeddedImage, {
          x: 0, y: 0,
          width: embeddedImage.width,
          height: embeddedImage.height
        });
      }

      const outputBytes = await pdf.save();
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the PDF file.");
      }

      setJpgResult({
        title: "Images converted to PDF!",
        detail: `${jpgFiles.length} image(s) added successfully.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: "KivPDF-Images.pdf",
        downloadLabel: "Download PDF",
        anotherLabel: "Convert another set of images"
      });
    } catch (err) {
      console.error("JPG to PDF error:", err);
      setJpgError("Conversion error: " + (err.message || "Could not convert these images."));
    } finally {
      setLoading("");
    }
  }

  function selectRotateFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setRotateFile(file || null);
    setRotateResult(null);
    setRotateError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function rotatePDF() {
    if (loading) return;
    if (!rotateFile) {
      setRotateError("Please select a PDF file first.");
      return;
    }

    setLoading("rotate");
    setRotateError("");
    setRotateResult(null);

    try {
      const pdf = await PDFDocument.load(
        new Uint8Array(await rotateFile.arrayBuffer())
      );
      const pages = pdf.getPages();
      if (!pages.length) throw new Error("This PDF has no pages.");

      const selectedPages = rotatePages.trim().toLowerCase() === "all"
        ? pages.map((_, index) => index)
        : parsePageRanges(rotatePages, pages.length).map(page => page - 1);

      selectedPages.forEach(index => {
        const page = pages[index];
        page.setRotation(degrees(
          (page.getRotation().angle + Number(rotateAngle)) % 360
        ));
      });

      const outputBytes = await pdf.save();
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the rotated PDF.");
      }

      setRotateResult({
        title: "PDF pages rotated successfully!",
        detail: `${selectedPages.length} page(s) rotated by ${rotateAngle} degrees.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: rotateFile.name.replace(/\.pdf$/i, "-rotated.pdf"),
        downloadLabel: "Download rotated PDF",
        anotherLabel: "Rotate another PDF"
      });
    } catch (err) {
      console.error("PDF rotation error:", err);
      setRotateError("Rotation error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  function selectProtectFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setProtectFile(file || null);
    setProtectResult(null);
    setProtectError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function protectPDF() {
    if (loading) return;
    if (!protectFile) {
      setProtectError("Please select a PDF file first.");
      return;
    }
    if (protectPassword.length < 6) {
      setProtectError("Password must be at least 6 characters.");
      return;
    }
    if (protectPassword !== protectConfirm) {
      setProtectError("Passwords do not match.");
      return;
    }

    setLoading("protect");
    setProtectError("");
    setProtectResult(null);

    let qpdf;
    const inputPath = "/protect-input.pdf";
    const outputPath = "/protect-output.pdf";

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });
      qpdf.FS.writeFile(
        inputPath,
        new Uint8Array(await protectFile.arrayBuffer())
      );

      const ownerPassword = crypto.randomUUID() + crypto.randomUUID();
      const exitCode = qpdf.callMain([
        "--encrypt", protectPassword, ownerPassword, "256",
        "--", inputPath, outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error("QPDF could not encrypt this PDF.");
      }

      const output = qpdf.FS.readFile(outputPath);
      if (!output || output.length < 5) {
        throw new Error("The protected PDF is empty or invalid.");
      }

      setProtectResult({
        title: "PDF protected successfully!",
        detail: "Your PDF is now password protected.",
        blob: new Blob([output], { type: "application/pdf" }),
        filename: protectFile.name.replace(/\.pdf$/i, "-protected.pdf"),
        downloadLabel: "Download protected PDF",
        anotherLabel: "Protect another PDF"
      });
    } catch (err) {
      console.error("PDF protection error:", err);
      setProtectError("Protection error: " + (err.message || "Unknown error"));
    } finally {
      if (qpdf) {
        try { qpdf.FS.unlink(inputPath); } catch {}
        try { qpdf.FS.unlink(outputPath); } catch {}
      }
      setLoading("");
    }
  }

  function selectUnlockFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setUnlockFile(file || null);
    setUnlockResult(null);
    setUnlockError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function unlockPDF() {
    if (loading) return;
    if (!unlockFile) {
      setUnlockError("Please select a PDF file first.");
      return;
    }
    if (!unlockPassword) {
      setUnlockError("Please enter the PDF password.");
      return;
    }

    setLoading("unlock");
    setUnlockError("");
    setUnlockResult(null);

    let qpdf;
    const inputPath = "/unlock-input.pdf";
    const outputPath = "/unlock-output.pdf";

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });
      qpdf.FS.writeFile(
        inputPath,
        new Uint8Array(await unlockFile.arrayBuffer())
      );

      const exitCode = qpdf.callMain([
        `--password=${unlockPassword}`,
        "--decrypt", inputPath, outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error("Could not unlock this PDF. Check your password and try again.");
      }

      const output = qpdf.FS.readFile(outputPath);
      if (!output || output.length < 5) {
        throw new Error("The unlocked PDF is empty or invalid.");
      }

      const pdfHeader = String.fromCharCode(...Array.from(output.slice(0, 5)));
      if (pdfHeader !== "%PDF-") {
        throw new Error("The generated file is not a valid PDF.");
      }

      setUnlockResult({
        title: "PDF unlocked successfully!",
        detail: "Your PDF is ready to download without its password.",
        blob: new Blob([new Uint8Array(output)], { type: "application/pdf" }),
        filename: unlockFile.name.replace(/\.pdf$/i, "-unlocked.pdf"),
        downloadLabel: "Download unlocked PDF",
        anotherLabel: "Unlock another PDF"
      });
    } catch (err) {
      console.error("PDF unlock error:", err);
      setUnlockError("Unlock error: " + (err.message || "Could not unlock this PDF."));
    } finally {
      if (qpdf) {
        try { qpdf.FS.unlink(inputPath); } catch {}
        try { qpdf.FS.unlink(outputPath); } catch {}
      }
      setLoading("");
    }
  }

  // EXTRACT PAGES
  function selectExtractFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setExtractFile(file || null);
    setExtractResult(null);
    setExtractError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function extractPagesPDF() {
    if (loading) return;
    if (!extractFile) {
      setExtractError("Please select a PDF file first.");
      return;
    }

    setLoading("extract");
    setExtractError("");
    setExtractResult(null);

    try {
      const sourcePdf = await PDFDocument.load(
        new Uint8Array(await extractFile.arrayBuffer())
      );
      const totalPages = sourcePdf.getPageCount();
      const selectedPages = parsePageRanges(extractRanges, totalPages);

      if (!selectedPages.length) throw new Error("No pages were selected.");

      const outputPdf = await PDFDocument.create();
      const copiedPages = await outputPdf.copyPages(
        sourcePdf, selectedPages.map(page => page - 1)
      );
      copiedPages.forEach(page => outputPdf.addPage(page));

      const outputBytes = await outputPdf.save();
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the extracted PDF.");
      }

      setExtractResult({
        title: "Pages extracted successfully!",
        detail: `${selectedPages.length} page(s) extracted from your PDF.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: extractFile.name.replace(/\.pdf$/i, "-extracted.pdf"),
        downloadLabel: "Download extracted PDF",
        anotherLabel: "Extract pages from another PDF"
      });
    } catch (err) {
      console.error("Extract pages error:", err);
      setExtractError("Extraction error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  // REPAIR PDF
  function selectRepairFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setRepairFile(file || null);
    setRepairResult(null);
    setRepairError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function repairPDF() {
    if (loading) return;
    if (!repairFile) {
      setRepairError("Please select a PDF file first.");
      return;
    }

    setLoading("repair");
    setRepairError("");
    setRepairResult(null);

    let qpdf;
    const inputPath = "/repair-input.pdf";
    const outputPath = "/repair-output.pdf";

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });
      qpdf.FS.writeFile(
        inputPath,
        new Uint8Array(await repairFile.arrayBuffer())
      );

      const exitCode = qpdf.callMain([
        "--warning-exit-0",
        inputPath,
        outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error("QPDF could not repair this document.");
      }

      const output = qpdf.FS.readFile(outputPath);
      if (!output || output.length < 5) {
        throw new Error("The repaired PDF is empty or invalid.");
      }

      const header = String.fromCharCode(...Array.from(output.slice(0, 5)));
      if (header !== "%PDF-") {
        throw new Error("The output is not a valid PDF file.");
      }

      setRepairResult({
        title: "PDF repair attempt completed!",
        detail: "The PDF was rewritten. Please open it to verify that its pages are readable.",
        blob: new Blob([new Uint8Array(output)], { type: "application/pdf" }),
        filename: repairFile.name.replace(/\.pdf$/i, "-repaired.pdf"),
        downloadLabel: "Download repaired PDF",
        anotherLabel: "Repair another PDF"
      });
    } catch (err) {
      console.error("PDF repair error:", err);
      setRepairError("Repair error: " + (err.message || "This PDF could not be repaired."));
    } finally {
      if (qpdf) {
        try { qpdf.FS.unlink(inputPath); } catch {}
        try { qpdf.FS.unlink(outputPath); } catch {}
      }
      setLoading("");
    }
  }

  // OCR PDF
  function selectOcrFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setOcrFile(file || null);
    setOcrResult(null);
    setOcrError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function runOCR() {
    if (loading) return;
    if (!ocrFile) {
      setOcrError("Please select a PDF file first.");
      return;
    }

    setLoading("ocr");
    setOcrError("");
    setOcrResult(null);

    let pdf;
    let worker;

    try {
      const bytes = new Uint8Array(await ocrFile.arrayBuffer());
      pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      let fullText = "";
      let ocrPages = 0;

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setLoading("ocr-" + pageNumber);
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const textItems = textContent.items.filter(item => typeof item.str === "string");
        const nativeText = textItems
          .map(item => item.str)
          .join(" ")
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
          .replace(/\s+/g, " ")
          .trim();

        // PDF.js can return readable-looking text even when the first glyph of
        // multiple lines was dropped. Count lowercase starts after actual line
        // boundaries; a cluster is a useful corruption signal, not a sole rule.
        let lineStartCount = 0;
        let lowercaseLineStartCount = 0;
        let atLineStart = true;
        for (const item of textItems) {
          const value = item.str.trim();
          if (atLineStart && value) {
            const firstWord = value.match(/[\p{L}]+/u)?.[0] || "";
            if (firstWord) {
              lineStartCount++;
              if (/^[a-z]/.test(firstWord)) lowercaseLineStartCount++;
            }
          }
          atLineStart = Boolean(item.hasEOL);
        }
        const suspiciousLineStarts = lineStartCount >= 5 &&
          lowercaseLineStartCount >= 3 &&
          lowercaseLineStartCount / lineStartCount >= 0.4;

        const languageChars = ocrLanguage === "ara"
          ? (nativeText.match(/[\u0600-\u06FF]/g) || []).length
          : (nativeText.match(/[A-Za-z]/g) || []).length;
        const meaningfulChars = (nativeText.match(/[\p{L}\p{N}]/gu) || []).length;
        const hasBrokenGlyphs = /[\uFFFD\uE000-\uF8FF\u25A1\u25A0]/u.test(nativeText);
        const hasSuspiciousText = hasBrokenGlyphs || suspiciousLineStarts ||
          (nativeText.length >= 20 && (
            meaningfulChars / Math.max(nativeText.length, 1) < 0.35 ||
            (languageChars === 0 && meaningfulChars > 0)
          ));

        let pageText = nativeText;
        let usedOcr = false;

        // Keep healthy embedded text for speed and fidelity. OCR pages with no text
        // or clear extraction artifacts such as replacement/private-use glyphs.
        if (ocrForce || nativeText.replace(/\s/g, "").length < 20 || hasSuspiciousText) {
          if (!worker) worker = await createWorker(ocrLanguage);
          // Cover pages often mix logos, decorative marks and small title text.
          // Render only the first page at a higher resolution, while capping the
          // largest dimension to avoid excessive canvas memory on unusually large PDFs.
          const baseViewport = page.getViewport({ scale: 1 });
          const targetScale = pageNumber === 1
            ? Math.min(3.5, 3500 / Math.max(baseViewport.width, baseViewport.height))
            : 2.5;
          const viewport = page.getViewport({ scale: targetScale });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d", { willReadFrequently: pageNumber === 1 });
          if (!context) throw new Error("Your browser could not create an OCR canvas.");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: context, viewport }).promise;

          // Apply a gentle contrast lift to the cover only. Avoid hard thresholding,
          // which can erase thin strokes in small text and logos.
          if (pageNumber === 1) {
            const image = context.getImageData(0, 0, canvas.width, canvas.height);
            const pixels = image.data;
            for (let i = 0; i < pixels.length; i += 4) {
              for (let channel = 0; channel < 3; channel++) {
                pixels[i + channel] = Math.max(0, Math.min(255,
                  (pixels[i + channel] - 128) * 1.2 + 128
                ));
              }
            }
            context.putImageData(image, 0, 0);
          }

          const recognition = await worker.recognize(canvas);
          const recognizedText = (recognition.data.text || "")
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
            .replace(/[ \t]+/g, " ")
            .replace(/\n{3,}/g, "\n\n")
            .trim();

          // Avoid replacing useful native text with an empty/very weak OCR result.
          if (recognizedText && (
            ocrForce ||
            !nativeText ||
            hasSuspiciousText ||
            recognizedText.replace(/\s/g, "").length > nativeText.replace(/\s/g, "").length * 1.5
          )) {
            pageText = recognizedText;
            usedOcr = true;
          }
          canvas.width = 0;
          canvas.height = 0;
        }

        if (usedOcr) ocrPages++;
        fullText += "\n\n--- Page " + pageNumber + " ---\n\n";
        fullText += pageText || "[No text detected]";
        page.cleanup();
      }

      const textBlob = new Blob([fullText.trim()], {
        type: "text/plain;charset=utf-8"
      });

      setOcrResult({
        title: "Text extraction completed!",
        detail: "Text extracted from " + pdf.numPages + " page(s). " + (ocrForce ? "Force OCR was enabled; OCR was used on " : "OCR fallback was used on ") + ocrPages + " page(s).",
        blob: textBlob,
        filename: ocrFile.name.replace(/\.pdf$/i, "-ocr.txt"),
        downloadLabel: "Download recognized text",
        anotherLabel: "Run OCR on another PDF"
      });
    } catch (err) {
      console.error("OCR error:", err);
      setOcrError("OCR error: " + (err.message || "Could not recognize text in this PDF."));
    } finally {
      if (worker) {
        try { await worker.terminate(); } catch {}
      }
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }

  // FLATTEN PDF
  function selectFlattenFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setFlattenFile(file || null);
    setFlattenResult(null);
    setFlattenError(
      !file && selectedFiles?.length ? "Please select a valid PDF file." : ""
    );
  }

  async function flattenPDF() {
    if (loading) return;
    if (!flattenFile) {
      setFlattenError("Please select a PDF file first.");
      return;
    }

    setLoading("flatten");
    setFlattenError("");
    setFlattenResult(null);

    let pdf;

    try {
      const bytes = new Uint8Array(await flattenFile.arrayBuffer());
      pdf = await pdfjsLib.getDocument({ data: bytes }).promise;

      const outputPdf = await PDFDocument.create();

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setLoading(`flatten-${pageNumber}`);

        const sourcePage = await pdf.getPage(pageNumber);
        const viewport = sourcePage.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Your browser could not create a page canvas.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await sourcePage.render({
          canvasContext: context,
          viewport
        }).promise;

        const imageBlob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            blob => blob
              ? resolve(blob)
              : reject(new Error(`Could not flatten page ${pageNumber}.`)),
            "image/jpeg",
            0.88
          );
        });

        const imageBytes = new Uint8Array(await imageBlob.arrayBuffer());
        const embeddedImage = await outputPdf.embedJpg(imageBytes);

        const pageWidth = viewport.width / 1.5;
        const pageHeight = viewport.height / 1.5;
        const outputPage = outputPdf.addPage([pageWidth, pageHeight]);

        outputPage.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight
        });

        canvas.width = 0;
        canvas.height = 0;
        sourcePage.cleanup();
      }

      const outputBytes = await outputPdf.save();
      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the flattened PDF.");
      }

      setFlattenResult({
        title: "PDF flattened successfully!",
        detail: "Pages were converted into images. Text will no longer be selectable, and interactive form fields will not remain editable.",
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: flattenFile.name.replace(/\.pdf$/i, "-flattened.pdf"),
        downloadLabel: "Download flattened PDF",
        anotherLabel: "Flatten another PDF"
      });
    } catch (err) {
      console.error("PDF flatten error:", err);
      setFlattenError("Flatten error: " + (err.message || "Could not flatten this PDF."));
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }
  async function runNewTool() {
    if (loading || !newToolFile || !selectedTool) return;
    const name = selectedTool.name;
    const implementedTools = ["PDF to PNG", "Add Page Numbers", "Watermark PDF", "Crop PDF", "Resize PDF", "Remove Pages", "Edit Metadata"];
    if (!implementedTools.includes(name)) {
      setNewToolError("This tool is not available yet. It has been disabled until its full processing workflow is implemented.");
      return;
    }
    setLoading("new-tool");
    setNewToolError("");
    setNewToolResult(null);
    let pdf;
    try {
      const bytes = new Uint8Array(await newToolFile.arrayBuffer());
      if (name === "PDF to PNG") {
        pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        const zip = new JSZip();
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const viewport = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Could not create image canvas.");
          await page.render({ canvasContext: ctx, viewport }).promise;
          const blob = await new Promise((resolve, reject) => canvas.toBlob(
            value => value ? resolve(value) : reject(new Error("PNG conversion failed.")), "image/png"
          ));
          zip.file(`page-${n}.png`, blob);
          canvas.width = 0; canvas.height = 0;
          page.cleanup();
        }
        const output = await zip.generateAsync({ type: "blob" });
        setNewToolResult({ title: "PDF converted to PNG!", detail: `${pdf.numPages} PNG images created.`, blob: output, filename: newToolFile.name.replace(/\.pdf$/i, "") + "-png.zip", downloadLabel: "Download PNG images (ZIP)", anotherLabel: "Convert another PDF" });
      } else {
        let doc;
        try {
          doc = await PDFDocument.load(bytes);
        } catch (loadError) {
          if (name !== "Add Page Numbers") throw loadError;

          // Some valid PDFs use object structures that pdf-lib cannot resolve.
          // Rebuild only this operation from PDF.js-rendered pages as a safe fallback.
          pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
          const repairedDoc = await PDFDocument.create();
          const size = Number(toolOption || 12);

          for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const sourcePage = await pdf.getPage(pageNumber);
            const viewport = sourcePage.getViewport({ scale: 2 });
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Your browser could not create page images.");

            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await sourcePage.render({ canvasContext: context, viewport }).promise;

            const imageBytes = await new Promise((resolve, reject) => {
              canvas.toBlob(async blob => {
                if (!blob) {
                  reject(new Error("Could not prepare a page image."));
                  return;
                }
                try {
                  resolve(new Uint8Array(await blob.arrayBuffer()));
                } catch (error) {
                  reject(error);
                }
              }, "image/png");
            });

            const image = await repairedDoc.embedPng(imageBytes);
            const pageWidth = viewport.width / 2;
            const pageHeight = viewport.height / 2;
            const outputPage = repairedDoc.addPage([pageWidth, pageHeight]);
            outputPage.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
            outputPage.drawText(String(pageNumber), {
              x: pageWidth / 2 - 5,
              y: 18,
              size,
              color: rgb(0.2, 0.2, 0.2)
            });

            canvas.width = 0;
            canvas.height = 0;
            sourcePage.cleanup();
          }

          const output = await repairedDoc.save();
          setNewToolResult({
            title: "Page numbers added!",
            detail: `Processed ${pdf.numPages} page(s). This PDF required compatibility processing, so page contents were preserved as high-resolution images.`,
            blob: new Blob([output], { type: "application/pdf" }),
            filename: newToolFile.name.replace(/\.pdf$/i, "") + "-add-page-numbers.pdf",
            downloadLabel: "Download PDF",
            anotherLabel: "Process another PDF"
          });
          return;
        }
        const pages = doc.getPages();
        if (!pages.length) throw new Error("This PDF has no pages.");
        if (name === "Add Page Numbers") {
          const size = Number(toolOption || 12);
          pages.forEach((page, index) => {
            const { width } = page.getSize();
            page.drawText(String(index + 1), { x: width / 2 - 5, y: 18, size, color: rgb(0.2,0.2,0.2) });
          });
        } else if (name === "Watermark PDF") {
          const label = toolOption.trim();
          if (!label) throw new Error("Enter watermark text.");
          pages.forEach(page => {
            const { width, height } = page.getSize();
            page.drawText(label, { x: width * 0.15, y: height * 0.48, size: 34, color: rgb(0.75,0.75,0.75), opacity: 0.35, rotate: degrees(-35) });
          });
        } else if (name === "Crop PDF") {
          const margin = Math.max(0, Math.min(40, Number(toolOption || 10))) / 100;
          pages.forEach(page => {
            const { width, height } = page.getSize();
            page.setCropBox(width * margin, height * margin, width * (1 - 2 * margin), height * (1 - 2 * margin));
          });
        } else if (name === "Resize PDF") {
          const presets = { A4: [595.28,841.89], Letter: [612,792], A5: [419.53,595.28] };
          const [w,h] = presets[toolOption || "A4"];
          pages.forEach(page => page.setSize(w,h));
        } else if (name === "Remove Pages") {
          const indexes = parsePageRanges(toolOption, pages.length).map(page => page - 1).sort((a,b) => b-a);
          if (!indexes.length) throw new Error("Enter page numbers to remove, e.g. 2,4-5.");
          if (indexes.length >= pages.length) throw new Error("You cannot remove every page.");
          indexes.forEach(index => doc.removePage(index));
        } else if (name === "Sign PDF") {
          const signature = toolOption.trim();
          if (!signature) throw new Error("Enter the name or signature text first.");
          pages[0].drawText(signature, { x: 60, y: 45, size: 22, color: rgb(0.08,0.08,0.08) });
        } else if (name === "Edit PDF") {
          const text = toolOption.trim();
          if (!text) throw new Error("Enter the text to add to the first page.");
          pages[0].drawText(text, { x: 50, y: 50, size: 14, color: rgb(0,0,0), maxWidth: pages[0].getSize().width - 100 });
        } else if (name === "Redact PDF") {
          throw new Error("Secure redaction is not available yet. Drawing black boxes is not enough to permanently remove hidden text or data.");
        } else if (name === "Edit Metadata") {
          doc.setTitle(toolOption.trim() || newToolFile.name.replace(/\\.pdf$/i, ""));
          if (toolOption2.trim()) doc.setAuthor(toolOption2.trim());
        } else if (name === "Compare PDF") {
          if (!compareFile) throw new Error("Choose a second PDF file to compare.");
          const other = await PDFDocument.load(await compareFile.arrayBuffer());
          const otherPages = other.getPages();
          const sameCount = pages.length === otherPages.length;
          const sizeMatches = sameCount && pages.every((page, index) => {
            const a = page.getSize(), b = otherPages[index].getSize();
            return Math.abs(a.width-b.width) < 1 && Math.abs(a.height-b.height) < 1;
          });
          setNewToolResult({ title: "PDF comparison complete", detail: `First file: ${pages.length} pages. Second file: ${otherPages.length} pages. Page counts: ${sameCount ? "match" : "different"}. Page dimensions: ${sizeMatches ? "match" : "different or not comparable"}. This checks structure, not text-level differences.`, filename: "", downloadLabel: "", anotherLabel: "Compare again" });
          return;
        }
        const output = await doc.save();
        setNewToolResult({ title: name + " completed!", detail: `Processed ${pages.length} page(s).`, blob: new Blob([output], { type: "application/pdf" }), filename: newToolFile.name.replace(/\.pdf$/i, "") + "-" + name.toLowerCase().replaceAll(" ","-") + ".pdf", downloadLabel: "Download PDF", anotherLabel: "Process another PDF" });
      }
    } catch (err) {
      console.error(name + " error:", err);
      setNewToolError(err.message || "Could not process this PDF.");
    } finally {
      if (pdf) { try { await pdf.destroy(); } catch {} }
      setLoading("");
    }
  }

  function toolSlug(tool) {
    return tool.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function openTool(tool) {
    setMenuOpen(false);
    const slug = toolSlug(tool);
    window.history.pushState({}, "", "/tools/" + slug);
    setToolPageSlug(slug);
    setSelectedTool(tool);
    setNewToolFile(null);
    setNewToolResult(null);
    setNewToolError("");
    setToolOption("");
    setToolOption2("");
    setCompareFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToTools() {
    window.history.pushState({}, "", "/");
    setToolPageSlug("");
    setSelectedTool(null);
    setNewToolFile(null);
    setNewToolResult(null);
    setNewToolError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const homeMeta = {"English":["KivPDF - All-in-One PDF Tools","Free and easy online PDF tools. Merge, split, compress and convert PDF files."],"Español":["KivPDF - Herramientas PDF en línea","Herramientas PDF gratuitas y sencillas. Combina, divide, comprime y convierte archivos PDF."],"Français":["KivPDF - Outils PDF en ligne","Des outils PDF gratuits et simples. Fusionnez, divisez, compressez et convertissez vos fichiers PDF."],"Deutsch":["KivPDF - All-in-One PDF-Werkzeuge","Kostenlose und einfache PDF-Tools. PDFs zusammenführen, teilen, komprimieren und konvertieren."],"Italiano":["KivPDF - Strumenti PDF online","Strumenti PDF gratuiti e semplici. Unisci, dividi, comprimi e converti file PDF."],"Português":["KivPDF - Ferramentas PDF online","Ferramentas PDF gratuitas e fáceis. Junte, divida, comprima e converta arquivos PDF."],"日本語":["KivPDF - オンラインPDFツール","無料で簡単に使えるPDFツール。PDFの結合、分割、圧縮、変換ができます。"],"Русский":["KivPDF — универсальные PDF-инструменты","Бесплатные и простые PDF-инструменты: объединение, разделение, сжатие и конвертация файлов."],"한국어":["KivPDF - 올인원 PDF 도구","무료로 간편하게 사용하는 PDF 도구. PDF 병합, 분할, 압축 및 변환."],"中文 (简体)":["KivPDF - 一站式 PDF 工具","免费易用的在线 PDF 工具，可合并、拆分、压缩和转换 PDF 文件。"],"中文 (繁體)":["KivPDF - 一站式 PDF 工具","免費易用的線上 PDF 工具，可合併、分割、壓縮及轉換 PDF 檔案。"],"العربية":["KivPDF - أدوات PDF متكاملة","أدوات مجانية وسهلة لدمج ملفات PDF وتقسيمها وضغطها وتحويلها."],"Български":["KivPDF - PDF инструменти онлайн","Безплатни и лесни PDF инструменти за обединяване, разделяне, компресиране и конвертиране."],"Català":["KivPDF - Eines PDF en línia","Eines PDF gratuïtes i senzilles per combinar, dividir, comprimir i convertir fitxers PDF."],"Nederlands":["KivPDF - Online PDF-hulpmiddelen","Gratis en eenvoudige PDF-tools om PDF-bestanden samen te voegen, te splitsen, te comprimeren en te converteren."],"Ελληνικά":["KivPDF - Εργαλεία PDF","Δωρεάν και εύχρηστα εργαλεία PDF για συγχώνευση, διαχωρισμό, συμπίεση και μετατροπή αρχείων."],"हिन्दी":["KivPDF - सभी PDF टूल एक जगह","PDF फ़ाइलों को जोड़ने, बाँटने, संपीड़ित करने और बदलने के लिए मुफ़्त व आसान ऑनलाइन टूल।"],"Bahasa Indonesia":["KivPDF - Semua Alat PDF","Alat PDF online gratis dan mudah untuk menggabungkan, memisahkan, mengompres, dan mengonversi file PDF."],"Bahasa Melayu":["KivPDF - Semua Alat PDF","Alat PDF dalam talian percuma dan mudah untuk menggabung, memisah, memampat dan menukar fail PDF."],"Polski":["KivPDF - Kompleksowe narzędzia PDF","Darmowe i łatwe narzędzia PDF. Łącz, dziel, kompresuj i konwertuj pliki PDF."],"Svenska":["KivPDF - Alla PDF-verktyg","Gratis och enkla PDF-verktyg. Slå ihop, dela, komprimera och konvertera PDF-filer."],"ภาษาไทย":["KivPDF - เครื่องมือ PDF ครบวงจร","เครื่องมือ PDF ออนไลน์ฟรี ใช้งานง่าย สำหรับรวม แยก บีบอัด และแปลงไฟล์ PDF"],"Türkçe":["KivPDF - Hepsi Bir Arada PDF Araçları","PDF dosyalarını birleştirmek, bölmek, sıkıştırmak ve dönüştürmek için ücretsiz ve kolay araçlar."],"Українська":["KivPDF — універсальні інструменти PDF","Безкоштовні та прості інструменти для об’єднання, поділу, стиснення й конвертації PDF."],"Tiếng Việt":["KivPDF - Bộ công cụ PDF toàn diện","Công cụ PDF trực tuyến miễn phí, dễ dùng để gộp, tách, nén và chuyển đổi tệp PDF."],"Kiswahili":["KivPDF - Zana Kamili za PDF","Zana za PDF za bure na rahisi za kuunganisha, kugawanya, kufinya na kubadilisha faili za PDF."]};
    const title = selectedTool ? getToolText(selectedTool, "name") : homeMeta[selectedLanguage][0];
    const pageDescription = selectedTool ? getToolText(selectedTool, "desc") : homeMeta[selectedLanguage][1];
    document.title = title + (selectedTool ? " - KivPDF" : "");
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", pageDescription);
  }, [selectedTool, selectedLanguage]);

  useEffect(() => {
    const syncRoute = () => {
      const slug = window.location.pathname.match(/^\/tools\/([^/]+)\/?$/)?.[1] || "";
      setToolPageSlug(slug);
      setSelectedTool(slug ? tools.find(tool => tool.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === slug) || null : null);
    };
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  function goToSection(sectionId) {
    setMenuOpen(false);
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth"
    });
  }

  const toolCategories = ["All", "Workflows", "Organize PDF", "Optimize PDF", "Convert PDF", "Edit PDF", "PDF Security", "PDF Intelligence"];
  const getToolCategory = (name) => {
    if (["Merge PDF", "Split PDF"].includes(name)) return "Workflows";
    if (["Organize PDF", "Remove Pages", "Extract Pages", "Add Page Numbers", "Compare PDF", "Crop PDF", "Resize PDF"].includes(name)) return "Organize PDF";
    if (["Compress PDF", "Repair PDF", "OCR PDF", "Flatten PDF"].includes(name)) return "Optimize PDF";
    if (["PDF to Word", "PDF to PowerPoint", "PDF to Excel", "Word to PDF", "PowerPoint to PDF", "Excel to PDF", "PDF to JPG", "JPG to PDF", "HTML to PDF", "PDF to PDF/A"].includes(name)) return "Convert PDF";
    if (["Edit PDF", "Sign PDF", "Watermark PDF", "Redact PDF", "Extract Images", "Edit Metadata"].includes(name)) return "Edit PDF";
    if (["Unlock PDF", "Protect PDF"].includes(name)) return "PDF Security";
    return "PDF Intelligence";
  };
  const filteredTools = tools.filter(tool =>
    (activeCategory === "All" || getToolCategory(tool.name) === activeCategory) &&
    (getToolText(tool, "name") + " " + getToolText(tool, "desc") + " " + tool.name + " " + tool.desc).toLowerCase().includes(toolSearch.toLowerCase())
  );

  return (
    <div className={`site${toolPageSlug ? " tool-page-mode" : ""}`} lang={{"English":"en","Español":"es","Français":"fr","Deutsch":"de","Italiano":"it","Português":"pt","日本語":"ja","Русский":"ru","한국어":"ko","中文 (简体)":"zh-CN","中文 (繁體)":"zh-TW","العربية":"ar","Български":"bg","Català":"ca","Nederlands":"nl","Ελληνικά":"el","हिन्दी":"hi","Bahasa Indonesia":"id","Bahasa Melayu":"ms","Polski":"pl","Svenska":"sv","ภาษาไทย":"th","Türkçe":"tr","Українська":"uk","Tiếng Việt":"vi","Kiswahili":"sw"}[selectedLanguage] || "en"} dir={selectedLanguage === "العربية" ? "rtl" : "ltr"}>
      <header className="header">
        <a className="logo" href="#">
          <img src="/logo.JPEG" alt="KivPDF" className="logo-image" />
        </a>

        <nav>
          <a href="/" onClick={event => { if (toolPageSlug) { event.preventDefault(); backToTools(); } }}>All Tools</a>
          <a href="/#features" onClick={event => { if (toolPageSlug) { event.preventDefault(); backToTools(); setTimeout(() => goToSection("features"), 50); } }}>Features</a>
          <a href="/#about" onClick={event => { if (toolPageSlug) { event.preventDefault(); backToTools(); setTimeout(() => goToSection("about"), 50); } }}>About</a>
        </nav>

        <div className="language-picker">
          <button type="button" className="language-trigger" aria-label="Choose language" aria-expanded={languageOpen} onClick={() => setLanguageOpen(open => !open)}>
            <Globe size={19} /><span>{selectedLanguage === "English" ? "EN" : selectedLanguage}</span>
          </button>
          {languageOpen && <>
            <button type="button" className="language-backdrop" aria-label="Close language menu" onClick={() => setLanguageOpen(false)} />
            <div className="language-dropdown" role="dialog" aria-label="Select language">
              <div className="language-dropdown-title">Choose your language</div>
              <div className="language-grid">
                {languages.map(([label, englishName]) => (
                  <button type="button" key={englishName} className={selectedLanguage === label ? "language-option selected" : "language-option"} onClick={() => { setSelectedLanguage(label); try { localStorage.setItem("kivpdf-language", label); } catch {} setLanguageOpen(false); }}>
                    <span>{label}</span>{selectedLanguage === label && <CheckCircle2 size={15} />}
                  </button>
                ))}
              </div>
            </div>
          </>}
        </div>

        <a className="header-button" href="#merge">
          Get Started <ArrowRight size={16} />
        </a>

        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(current => !current)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* SIDE MENU */}
      {menuOpen && (
        <>
          <div
            onClick={() => setMenuOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              zIndex: 999,
              backdropFilter: "blur(2px)"
            }}
          />

          <aside
            style={{
              position: "fixed",
              top: 0,
              insetInlineEnd: 0,
              bottom: 0,
              width: "min(340px, 88vw)",
              background: "#fff",
              zIndex: 1000,
              boxShadow: "-8px 0 30px rgba(0,0,0,0.14)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              animation: "kivMenuSlide 0.22s ease"
            }}
          >
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "20px",
              borderBottom: "1px solid #eee"
            }}>
              <a
                href="#"
                onClick={() => setMenuOpen(false)}
                style={{ display: "flex", alignItems: "center" }}
              >
                <img
                  src="/logo.JPEG"
                  alt="KivPDF"
                  style={{ maxWidth: 135, maxHeight: 42, objectFit: "contain" }}
                />
              </a>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                style={{
                  width: 38,
                  height: 38,
                  border: "1px solid #eee",
                  borderRadius: 9,
                  background: "#fff",
                  cursor: "pointer",
                  display: "grid",
                  placeItems: "center"
                }}
              >
                <X size={21} />
              </button>
            </div>

            <div style={{
              padding: 18,
              overflowY: "auto",
              flex: 1
            }}>
              <h3 style={{
                fontSize: 13,
                color: "#888",
                margin: "0 0 12px",
                letterSpacing: 1
              }}>
                NAVIGATION
              </h3>

              {[
                { label: "Home", id: "merge", icon: Layers },
                { label: "All Tools", id: "tools", icon: Files },
                { label: "Features", id: "features", icon: Zap },
                { label: "About", id: "about", icon: Globe }
              ].map(item => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSection(item.id)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "13px 12px",
                      marginBottom: 5,
                      border: 0,
                      borderRadius: 9,
                      background: "#f7f7f7",
                      color: "#222",
                      textAlign: "start",
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    <Icon size={19} />
                    {item.label}
                    <ArrowRight size={15} style={{ marginInlineStart: "auto" }} />
                  </button>
                );
              })}

              <div style={{
                height: 1,
                background: "#eee",
                margin: "20px 0"
              }} />

              <h3 style={{
                fontSize: 13,
                color: "#888",
                margin: "0 0 12px",
                letterSpacing: 1
              }}>
                PDF TOOLS
              </h3>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "10px 12px",
                border: "1px solid #ddd",
                borderRadius: 9,
                marginBottom: 14
              }}>
                <Search size={17} color="#888" />

                <input
                  type="text"
                  placeholder="Search tools..."
                  value={toolSearch}
                  onChange={event => setToolSearch(event.target.value)}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: 0,
                    outline: "none",
                    background: "transparent",
                    fontSize: 14
                  }}
                />

                {toolSearch && (
                  <button
                    type="button"
                    onClick={() => setToolSearch("")}
                    style={{
                      border: 0,
                      background: "transparent",
                      cursor: "pointer",
                      color: "#777"
                    }}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div style={{
                display: "grid",
                gap: 5
              }}>
                {filteredTools.map(tool => {
                  const Icon = tool.icon;

                  return (
                    <button
                      type="button"
                      key={tool.name}
                      onClick={() => openTool(tool)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        width: "100%",
                        padding: "11px 10px",
                        border: 0,
                        borderRadius: 9,
                        background: "#fff",
                        color: "#222",
                        textAlign: "start",
                        cursor: "pointer"
                      }}
                      onMouseEnter={event => {
                        event.currentTarget.style.background = "#f4f4f4";
                      }}
                      onMouseLeave={event => {
                        event.currentTarget.style.background = "#fff";
                      }}
                    >
                      <span style={{
                        width: 34,
                        height: 34,
                        flexShrink: 0,
                        display: "grid",
                        placeItems: "center",
                        background: "#f2f2f2",
                        borderRadius: 8
                      }}>
                        <Icon size={18} />
                      </span>

                      <span style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 14,
                        fontWeight: 600
                      }}>
                        {getToolText(tool, "name")}
                      </span>

                      <ArrowRight size={15} color="#999" />
                    </button>
                  );
                })}

                {filteredTools.length === 0 && (
                  <p style={{
                    textAlign: "center",
                    color: "#888",
                    padding: 15,
                    fontSize: 14
                  }}>
                    No tools found.
                  </p>
                )}
              </div>
            </div>

            <div style={{
              padding: 16,
              borderTop: "1px solid #eee",
              textAlign: "center",
              color: "#888",
              fontSize: 12
            }}>
              © {new Date().getFullYear()} KivPDF
            </div>
          </aside>
        </>
      )}

      <main>
        {toolPageSlug && selectedTool && (
          <div className="tool-page-toolbar">
            <button type="button" onClick={backToTools} className="tool-back-link"><ArrowRight size={16} /> All tools</button>
            <div><span>PDF TOOLS</span><h1>{getToolText(selectedTool, "name")}</h1><p>{getToolText(selectedTool, "desc")}</p></div>
            <span className={`tool-page-status ${selectedTool.active || selectedTool.ready ? "is-ready" : ""}`}>{selectedTool.active || selectedTool.ready ? "Available" : "Coming soon"}</span>
          </div>
        )}
        {toolPageSlug && selectedTool && <style>{`.tool-page-mode main > * { display: none !important; } .tool-page-mode main > .tool-page-toolbar { display: flex !important; } ${selectedTool.target === "merge" ? ".tool-page-mode main > .hero { display: block !important; } .tool-page-mode main > .hero > *:not(#merge) { display: none !important; } .tool-page-mode #merge { display: flex !important; }" : selectedTool.target ? `.tool-page-mode main > #${selectedTool.target} { display: flex !important; }` : ".tool-page-mode main > #new-tool-workspace { display: flex !important; }"}`}</style>}
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="hero-eyebrow-dot" /> SIMPLE. FAST. SECURE.</div>
            <h1>All your PDF tools.<br /><span>One simple place.</span></h1>
            <p>Everything you need to edit, convert, merge, compress and protect your PDF files — effortlessly and for free.</p>
            <div className="hero-actions">
              <a className="hero-cta" href="#tools">Explore PDF Tools <ArrowRight size={17} /></a>
              <span className="hero-note"><ShieldCheck size={17} /> Simple. Secure. Free.</span>
            </div>
            <div className="hero-benefits" aria-label="KivPDF benefits">
              <span><CheckCircle2 size={15} /> Easy to use</span>
              <span><CheckCircle2 size={15} /> Free tools</span>
              <span><CheckCircle2 size={15} /> No complicated setup</span>
            </div>
          </div>

          <div className="upload-box" id="merge">
            <div className="upload-icon"><UploadCloud size={36} /></div>
            <h2>Merge PDF files</h2>
            <p>Select two or more PDF files to combine them.</p>

            <label className="upload-button">
              Choose PDF Files
              <input type="file" accept=".pdf,application/pdf" multiple
                onChange={event => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }} />
            </label>

            {files.length > 0 && (
              <div style={{ width: "100%", marginTop: 20, textAlign: "start" }}>
                <strong>{files.length} PDF file(s) selected</strong>
                {files.map((file, index) => (
                  <div key={`${file.name}-${index}`} style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", gap: 10, padding: 10,
                    marginTop: 8, background: "#f3f3f3", borderRadius: 8
                  }}>
                    <span style={{ overflowWrap: "anywhere" }}>{index + 1}. {file.name}</span>
                    <button type="button" onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      style={{ border: 0, background: "transparent", cursor: "pointer" }}>
                      <X size={18} />
                    </button>
                  </div>
                ))}
                <button type="button" className="upload-button"
                  onClick={mergePDFs} disabled={!!loading}
                  style={{ marginTop: 18, border: 0 }}>
                  {loading === "merge" ? "Merging PDFs..." : "Merge PDFs"}
                </button>
                <ResultMessage result={mergeResult} error={mergeError}
                  onAnother={() => tryAnother("merge")} />
              </div>
            )}

            {!files.length && (
              <ResultMessage result={mergeResult} error={mergeError}
                onAnother={() => tryAnother("merge")} />
            )}
            <small><Lock size={13} /> Your files are processed in your browser</small>
          </div>

          <div className="trust-row">
            <span><ShieldCheck size={16} /> Secure Processing</span>
            <span><Zap size={16} /> Fast & Easy</span>
            <span><Globe size={16} /> Works Everywhere</span>
          </div>
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>

        {/* SPLIT PDF */}
        <section className="upload-box" id="split">
          <div className="upload-icon"><Scissors size={36} /></div>
          <h2>Split PDF files</h2>
          <p>Extract pages or divide your PDF into smaller files.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectSplitFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {splitFile && <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
            <FileText size={16} /> {splitFile.name} · {(splitFile.size / (1024 * 1024)).toFixed(2)} MB
          </p>}

          <div style={{ display: "grid", gap: 12, marginTop: 24, textAlign: "start" }}>
            <label><input type="radio" name="splitMode" checked={splitMode === "extract"} onChange={() => setSplitMode("extract")} /> Extract selected pages into one PDF</label>
            <label><input type="radio" name="splitMode" checked={splitMode === "single"} onChange={() => setSplitMode("single")} /> Each page as a separate PDF</label>
            <label><input type="radio" name="splitMode" checked={splitMode === "chunks"} onChange={() => setSplitMode("chunks")} /> Split into groups of pages</label>
          </div>

          {splitMode === "extract" && (
            <div style={{ marginTop: 18, textAlign: "start" }}>
              <label htmlFor="pageRanges">Page numbers or ranges</label>
              <input id="pageRanges" value={pageRanges}
                onChange={event => setPageRanges(event.target.value)}
                placeholder="Example: 1,3,5-8"
                style={{ display: "block", width: "100%", padding: 12, marginTop: 8, boxSizing: "border-box" }} />
            </div>
          )}

          {splitMode === "chunks" && (
            <div style={{ marginTop: 18, textAlign: "start" }}>
              <label htmlFor="pagesPerFile">Pages per PDF file</label>
              <input id="pagesPerFile" type="number" min="1"
                value={pagesPerFile}
                onChange={event => setPagesPerFile(event.target.value)}
                style={{ display: "block", width: "100%", padding: 12, marginTop: 8 }} />
            </div>
          )}

          <button type="button" className="upload-button" onClick={splitPDF}
            disabled={!!loading || !splitFile} style={{ marginTop: 22, border: 0 }}>
            {loading === "split" ? "Splitting PDF..." : "Split PDF"}
          </button>
          <ResultMessage result={splitResult} error={splitError}
            onAnother={() => tryAnother("split")} />
        </section>

        {/* ORGANIZE PDF */}
        <section className="upload-box organize-box" id="organize">
          <div className="upload-icon"><Files size={36} /></div>
          <h2>Organize PDF</h2>
          <p>Drag pages to reorder them, rotate individual pages, or remove pages you do not need.</p>

          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectOrganizeFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {organizeFile && (
            <div style={{ marginTop: 20, textAlign: "start" }}>
              <p style={{ overflowWrap: "anywhere" }}><FileText size={16} /> {organizeFile.name}</p>
              {loading === "organize-preview" && <p>Creating page previews...</p>}

              {organizePages.length > 0 && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, margin: "20px 0 14px" }}>
                    <strong>{organizePages.length} page(s) selected</strong>
                    <small>Drag and drop pages to change their order.</small>
                  </div>

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
                    gap: 14, width: "100%"
                  }}>
                    {organizePages.map((page, index) => (
                      <div key={page.id} draggable
                        onDragStart={() => setOrganizeDraggedId(page.id)}
                        onDragOver={event => event.preventDefault()}
                        onDrop={event => {
                          event.preventDefault();
                          moveOrganizePage(page.id);
                        }}
                        onDragEnd={() => setOrganizeDraggedId(null)}
                        style={{
                          minWidth: 0, padding: 10,
                          border: organizeDraggedId === page.id ? "2px dashed #555" : "1px solid #ddd",
                          borderRadius: 10, background: "#fff",
                          opacity: organizeDraggedId === page.id ? 0.5 : 1,
                          cursor: "grab", textAlign: "center"
                        }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                          <strong style={{ fontSize: 13 }}>Page {index + 1}</strong>
                          <GripVertical size={17} />
                        </div>
                        <div style={{
                          height: 175, display: "flex", justifyContent: "center",
                          alignItems: "center", overflow: "hidden",
                          background: "#f3f3f3", borderRadius: 6, padding: 5
                        }}>
                          <img src={page.thumbnail} alt={`Original page ${page.id}`}
                            draggable={false}
                            style={{
                              maxWidth: "100%", maxHeight: "100%",
                              objectFit: "contain",
                              transform: `rotate(${page.rotation}deg)`
                            }} />
                        </div>
                        <small style={{ display: "block", margin: "8px 0" }}>Original page {page.id}</small>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginTop: 8 }}>
                          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12 }}>
                            <button type="button" onClick={() => rotateOrganizePage(page.id)}
                              title="Rotate page" aria-label={`Rotate page ${page.id}`}
                              style={{ minWidth: 48, minHeight: 44, padding: 8, cursor: "pointer", borderRadius: 9 }}>
                              <RotateCw size={19} />
                            </button>
                            <button type="button" onClick={() => removeOrganizePage(page.id)}
                              title="Delete page" aria-label={`Delete page ${page.id}`}
                              style={{ minWidth: 48, minHeight: 44, padding: 8, cursor: "pointer", borderRadius: 9 }}>
                              <Trash2 size={19} />
                            </button>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 48px)", gridTemplateRows: "repeat(2, 44px)", gap: 5, justifyContent: "center", alignItems: "center" }}>
                            <span />
                            <button type="button" onClick={() => moveOrganizePageByStep(index, -1)}
                              title="Move page up" aria-label={`Move page ${index + 1} up`}
                              disabled={index === 0}
                              style={{ width: 48, height: 44, fontSize: 23, fontWeight: 800, border: "2px solid #2563eb", borderRadius: 9, background: index === 0 ? "#e5e7eb" : "#dbeafe", color: index === 0 ? "#9ca3af" : "#1d4ed8", cursor: index === 0 ? "not-allowed" : "pointer", touchAction: "manipulation" }}>
                              ↑
                            </button>
                            <span />
                            <button type="button" onClick={() => moveOrganizePageByStep(index, -1)}
                              title="Move page left" aria-label={`Move page ${index + 1} left`}
                              disabled={index === 0}
                              style={{ width: 48, height: 44, fontSize: 23, fontWeight: 800, border: "2px solid #2563eb", borderRadius: 9, background: index === 0 ? "#e5e7eb" : "#dbeafe", color: index === 0 ? "#9ca3af" : "#1d4ed8", cursor: index === 0 ? "not-allowed" : "pointer", touchAction: "manipulation" }}>
                              ←
                            </button>
                            <button type="button" onClick={() => moveOrganizePageByStep(index, 1)}
                              title="Move page down" aria-label={`Move page ${index + 1} down`}
                              disabled={index === organizePages.length - 1}
                              style={{ width: 48, height: 44, fontSize: 23, fontWeight: 800, border: "2px solid #2563eb", borderRadius: 9, background: index === organizePages.length - 1 ? "#e5e7eb" : "#dbeafe", color: index === organizePages.length - 1 ? "#9ca3af" : "#1d4ed8", cursor: index === organizePages.length - 1 ? "not-allowed" : "pointer", touchAction: "manipulation" }}>
                              ↓
                            </button>
                            <button type="button" onClick={() => moveOrganizePageByStep(index, 1)}
                              title="Move page right" aria-label={`Move page ${index + 1} right`}
                              disabled={index === organizePages.length - 1}
                              style={{ width: 48, height: 44, fontSize: 23, fontWeight: 800, border: "2px solid #2563eb", borderRadius: 9, background: index === organizePages.length - 1 ? "#e5e7eb" : "#dbeafe", color: index === organizePages.length - 1 ? "#9ca3af" : "#1d4ed8", cursor: index === organizePages.length - 1 ? "not-allowed" : "pointer", touchAction: "manipulation" }}>
                              →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <button type="button" className="upload-button" onClick={organizePDF}
            disabled={!!loading || !organizeFile || organizePages.length === 0}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "organize" ? "Saving PDF..." : "Save Organized PDF"}
          </button>
          <ResultMessage result={organizeResult} error={organizeError}
            onAnother={() => tryAnother("organize")} />
        </section>

        {/* COMPRESS PDF */}
        <section className="upload-box" id="compress">
          <div className="upload-icon"><Minimize2 size={36} /></div>
          <h2>Compress PDF files</h2>
          <p>Reduce PDF file size with safe document optimization. Embedded images are preserved without modification.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectCompressFile(event.target.files);
                event.target.value = "";
              }} />
          </label>
          {compressFile && (
            <>
              <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
                {compressFile.name} · {(compressFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
              <div style={{ width: "100%", marginTop: 18, textAlign: "start" }}>
                <strong>Choose compression level</strong>
                <div style={{
                  display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 9, marginTop: 10
                }}>
                  {[
                    { id: "low", name: "Low", detail: "Light · fastest" },
                    { id: "recommended", name: "Recommended", detail: "Balanced" },
                    { id: "high", name: "High", detail: "Maximum lossless" }
                  ].map(level => (
                    <button key={level.id} type="button"
                      onClick={() => setCompressLevel(level.id)}
                      aria-pressed={compressLevel === level.id}
                      style={{
                        minWidth: 0, padding: "12px 7px",
                        border: compressLevel === level.id ? "2px solid #2563eb" : "1px solid #d1d5db",
                        borderRadius: 9,
                        background: compressLevel === level.id ? "#eff6ff" : "#fff",
                        color: "#171717", cursor: "pointer", textAlign: "center"
                      }}>
                      <strong style={{ display: "block", fontSize: 13 }}>
                        {level.name}
                      </strong>
                      <small style={{ display: "block", marginTop: 5, fontSize: 10 }}>
                        {level.detail}
                      </small>
                    </button>
                  ))}
                </div>
                <small style={{ display: "block", marginTop: 9, color: "#666" }}>
                  All levels preserve embedded image data without reducing image quality.
                </small>
              </div>
            </>
          )}

          <button type="button" className="upload-button" onClick={compressPDF}
            disabled={!!loading || !compressFile} style={{ marginTop: 22, border: 0 }}>
            {loading === "compress" ? "Optimizing PDF..." : "Compress PDF"}
          </button>
          <ResultMessage result={compressResult} error={compressError}
            onAnother={() => tryAnother("compress")} />
        </section>

        {/* EXTRACT PAGES */}
        <section className="upload-box" id="extract">
          <div className="upload-icon"><FileText size={36} /></div>
          <h2>Extract Pages</h2>
          <p>Save selected pages from your PDF as a new PDF document.</p>

          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectExtractFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {extractFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {extractFile.name}
            </p>
          )}

          <div style={{ marginTop: 20, textAlign: "start" }}>
            <label htmlFor="extractRanges">Pages to extract</label>
            <input
              id="extractRanges"
              value={extractRanges}
              onChange={event => setExtractRanges(event.target.value)}
              placeholder="Example: 1,3,5-8"
              style={{
                display: "block", width: "100%", padding: 12,
                marginTop: 8, boxSizing: "border-box"
              }}
            />
            <small>Enter page numbers or ranges separated by commas.</small>
          </div>

          <button type="button" className="upload-button"
            onClick={extractPagesPDF}
            disabled={!!loading || !extractFile}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "extract" ? "Extracting Pages..." : "Extract Pages"}
          </button>

          <ResultMessage result={extractResult} error={extractError}
            onAnother={() => tryAnother("extract")} />
        </section>

        {/* REPAIR PDF */}
        <section className="upload-box" id="repair">
          <div className="upload-icon"><ShieldCheck size={36} /></div>
          <h2>Repair PDF</h2>
          <p>Try to rewrite a damaged PDF document and recover readable content.</p>

          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectRepairFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {repairFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {repairFile.name}
            </p>
          )}

          <button type="button" className="upload-button"
            onClick={repairPDF}
            disabled={!!loading || !repairFile}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "repair" ? "Repairing PDF..." : "Repair PDF"}
          </button>

          <ResultMessage result={repairResult} error={repairError}
            onAnother={() => tryAnother("repair")} />
        </section>

        {/* OCR PDF */}
        <section className="upload-box" id="ocr">
          <div className="upload-icon"><Search size={36} /></div>
          <h2>OCR PDF</h2>
          <p>Recognize text in scanned PDF pages and download it as a text file.</p>

          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectOcrFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {ocrFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {ocrFile.name}
            </p>
          )}

          <div style={{ marginTop: 20, textAlign: "start" }}>
            <label htmlFor="ocrLanguage">Recognition language</label>
            <select
              id="ocrLanguage"
              value={ocrLanguage}
              onChange={event => setOcrLanguage(event.target.value)}
              style={{
                display: "block", width: "100%", padding: 12,
                marginTop: 8, boxSizing: "border-box"
              }}
            >
              <option value="eng">English</option>
              <option value="ara">Arabic</option>
            </select>
          </div>

          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 18, textAlign: "start", cursor: "pointer" }}>
            <input type="checkbox" checked={ocrForce}
              onChange={event => setOcrForce(event.target.checked)}
              style={{ marginTop: 3 }} />
            <span>
              <strong>Force OCR</strong>
              <small style={{ display: "block", marginTop: 4, color: "#666", lineHeight: 1.5 }}>
                Run OCR on every page, even when the PDF already contains selectable text. This may take longer.
              </small>
            </span>
          </label>

          {loading.startsWith("ocr-") && (
            <p style={{ marginTop: 15 }}>
              Processing page {loading.replace("ocr-", "")}...
            </p>
          )}

          <button type="button" className="upload-button"
            onClick={runOCR}
            disabled={!!loading || !ocrFile}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "ocr" || loading.startsWith("ocr-")
              ? "Recognizing Text..."
              : "Start OCR"}
          </button>

          <ResultMessage result={ocrResult} error={ocrError}
            onAnother={() => tryAnother("ocr")} />
        </section>

        {/* FLATTEN PDF */}
        <section className="upload-box" id="flatten">
          <div className="upload-icon"><Layers size={36} /></div>
          <h2>Flatten PDF</h2>
          <p>Convert PDF pages into images inside a new PDF document.</p>

          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectFlattenFile(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {flattenFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {flattenFile.name}
            </p>
          )}

          {loading.startsWith("flatten-") && (
            <p style={{ marginTop: 15 }}>
              Processing page {loading.replace("flatten-", "")}...
            </p>
          )}

          <p style={{
            marginTop: 18, padding: 12, background: "#fff8e6",
            border: "1px solid #f3dfaa", borderRadius: 8,
            color: "#765b16", fontSize: 13, textAlign: "start"
          }}>
            Note: Flattening converts pages into images. Text will no longer be selectable, and interactive form fields will not remain editable.
          </p>

          <button type="button" className="upload-button"
            onClick={flattenPDF}
            disabled={!!loading || !flattenFile}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "flatten" || loading.startsWith("flatten-")
              ? "Flattening PDF..."
              : "Flatten PDF"}
          </button>

          <ResultMessage result={flattenResult} error={flattenError}
            onAnother={() => tryAnother("flatten")} />
        </section>

        {/* PDF TO JPG */}
        <section className="upload-box" id="pdf-to-jpg">
          <div className="upload-icon"><Image size={36} /></div>
          <h2>PDF to JPG</h2>
          <p>Convert every page of your PDF into a high-quality JPG image.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectImagePdf(event.target.files);
                event.target.value = "";
              }} />
          </label>
          {imageFile && <p style={{ marginTop: 15 }}>{imageFile.name} · {(imageFile.size / (1024 * 1024)).toFixed(2)} MB</p>}
          <button type="button" className="upload-button" onClick={convertPdfToJpg}
            disabled={!!loading || !imageFile} style={{ marginTop: 22, border: 0 }}>
            {loading === "image" ? "Converting PDF to JPG..." : "Convert to JPG"}
          </button>
          <ResultMessage result={imageResult} error={imageError}
            onAnother={() => tryAnother("image")} />
        </section>

        {/* JPG TO PDF */}
        <section className="upload-box" id="jpg-to-pdf">
          <div className="upload-icon"><FileType size={36} /></div>
          <h2>JPG to PDF</h2>
          <p>Convert JPG, JPEG and PNG images into one PDF file.</p>
          <label className="upload-button">
            Choose Images
            <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple
              onChange={event => {
                selectJpgFiles(event.target.files);
                event.target.value = "";
              }} />
          </label>

          {jpgFiles.length > 0 && (
            <div style={{ width: "100%", marginTop: 20, textAlign: "start" }}>
              <strong>{jpgFiles.length} image(s) selected</strong>
              {jpgFiles.map((file, index) => (
                <div key={`${file.name}-${index}`} style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", gap: 10, padding: 10,
                  marginTop: 8, background: "#f3f3f3", borderRadius: 8
                }}>
                  <span>{index + 1}. {file.name}</span>
                  <button type="button" onClick={() => removeJpgFile(index)}
                    style={{ border: 0, background: "transparent", cursor: "pointer" }}>
                    <X size={18} />
                  </button>
                </div>
              ))}
              <button type="button" className="upload-button"
                onClick={convertJpgToPdf} disabled={!!loading}
                style={{ marginTop: 18, border: 0 }}>
                {loading === "jpg" ? "Converting Images..." : "Convert to PDF"}
              </button>
            </div>
          )}
          <ResultMessage result={jpgResult} error={jpgError}
            onAnother={() => tryAnother("jpg")} />
        </section>

        {/* ROTATE PDF */}
        <section className="upload-box" id="rotate">
          <div className="upload-icon"><RotateCw size={36} /></div>
          <h2>Rotate PDF</h2>
          <p>Rotate all pages or selected pages in your PDF.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectRotateFile(event.target.files);
                event.target.value = "";
              }} />
          </label>
          {rotateFile && <p style={{ marginTop: 15 }}>{rotateFile.name}</p>}

          <div style={{ display: "grid", gap: 12, marginTop: 22, textAlign: "start" }}>
            <label htmlFor="rotatePages">Pages to rotate</label>
            <input id="rotatePages" value={rotatePages}
              onChange={event => setRotatePages(event.target.value)}
              placeholder="all or 1,3,5-8" style={{ padding: 12 }} />
            <small>Enter "all" or page numbers such as 1,3,5-8.</small>
            <label htmlFor="rotateAngle">Rotation angle</label>
            <select id="rotateAngle" value={rotateAngle}
              onChange={event => setRotateAngle(Number(event.target.value))}
              style={{ padding: 12 }}>
              <option value={90}>90° clockwise</option>
              <option value={180}>180°</option>
              <option value={270}>270° clockwise</option>
            </select>
          </div>
          <button type="button" className="upload-button" onClick={rotatePDF}
            disabled={!!loading || !rotateFile} style={{ marginTop: 22, border: 0 }}>
            {loading === "rotate" ? "Rotating PDF..." : "Rotate PDF"}
          </button>
          <ResultMessage result={rotateResult} error={rotateError}
            onAnother={() => tryAnother("rotate")} />
        </section>

        {/* PROTECT PDF */}
        <section className="upload-box" id="protect">
          <div className="upload-icon"><ShieldCheck size={36} /></div>
          <h2>Protect PDF</h2>
          <p>Add a password to prevent unauthorized access to your PDF.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectProtectFile(event.target.files);
                event.target.value = "";
              }} />
          </label>
          {protectFile && <p style={{ marginTop: 15 }}>{protectFile.name}</p>}

          <div style={{ display: "grid", gap: 12, marginTop: 22, textAlign: "start" }}>
            <label htmlFor="protectPassword">Password</label>
            <input id="protectPassword" type="password" value={protectPassword}
              onChange={event => setProtectPassword(event.target.value)}
              placeholder="At least 6 characters" autoComplete="new-password"
              style={{ padding: 12 }} />
            <label htmlFor="protectConfirm">Confirm password</label>
            <input id="protectConfirm" type="password" value={protectConfirm}
              onChange={event => setProtectConfirm(event.target.value)}
              placeholder="Enter password again" autoComplete="new-password"
              style={{ padding: 12 }} />
          </div>
          <button type="button" className="upload-button" onClick={protectPDF}
            disabled={!!loading || !protectFile} style={{ marginTop: 22, border: 0 }}>
            {loading === "protect" ? "Protecting PDF..." : "Protect PDF"}
          </button>
          <ResultMessage result={protectResult} error={protectError}
            onAnother={() => tryAnother("protect")} />
        </section>

        {/* UNLOCK PDF */}
        <section className="upload-box" id="unlock">
          <div className="upload-icon"><Unlock size={36} /></div>
          <h2>Unlock PDF</h2>
          <p>Remove the password from your PDF using its current password.</p>
          <label className="upload-button">
            Choose a PDF file
            <input type="file" accept=".pdf,application/pdf"
              onChange={event => {
                selectUnlockFile(event.target.files);
                event.target.value = "";
              }} />
          </label>
          {unlockFile && <p style={{ marginTop: 15 }}>{unlockFile.name}</p>}

          <div style={{ display: "grid", gap: 12, marginTop: 22, textAlign: "start" }}>
            <label htmlFor="unlockPassword">PDF password</label>
            <input id="unlockPassword" type="password" value={unlockPassword}
              onChange={event => setUnlockPassword(event.target.value)}
              placeholder="Enter your current PDF password"
              autoComplete="current-password" style={{ padding: 12 }} />
          </div>
          <button type="button" className="upload-button" onClick={unlockPDF}
            disabled={!!loading || !unlockFile || !unlockPassword}
            style={{ marginTop: 22, border: 0 }}>
            {loading === "unlock" ? "Unlocking PDF..." : "Unlock PDF"}
          </button>
          <ResultMessage result={unlockResult} error={unlockError}
            onAnother={() => tryAnother("unlock")} />
        </section>

        {/* NEW TOOL WORKSPACE */}
        {selectedTool && !selectedTool.active && (
          <section className="upload-box new-tool-workspace"
            id="new-tool-workspace">
            <button type="button"
              onClick={() => {
                setSelectedTool(null);
                setNewToolFile(null);
              }}
              style={{
                display: "flex", alignItems: "center", gap: 7,
                border: 0, background: "transparent",
                cursor: "pointer", marginBottom: 20
              }}>
              <ArrowRight size={17} style={{ transform: "rotate(180deg)" }} />
              Back to tools
            </button>

            {selectedTool.ready ? (
              <>
            <div className="upload-icon">
              {React.createElement(selectedTool.icon, { size: 36 })}
            </div>
            <h2>{getToolText(selectedTool, "name")}</h2>
            <p>{getToolText(selectedTool, "desc")}</p>

            <label className="upload-button">
              Choose PDF File
              <input type="file" accept=".pdf,application/pdf"
                onChange={event => {
                  const file = Array.from(event.target.files || []).find(isPdf);
                  setNewToolFile(file || null);
                  event.target.value = "";
                }} />
            </label>

            {newToolFile && (
              <p style={{ marginTop: 18, overflowWrap: "anywhere" }}>
                <FileText size={16} /> {newToolFile.name}
              </p>
            )}

            {selectedTool.name === "Add Page Numbers" && (
              <label style={{ display: "grid", gap: 8, marginTop: 18, textAlign: "start" }}>
                Font size
                <input type="number" min="8" max="36" value={toolOption || "12"} onChange={e => setToolOption(e.target.value)} style={{ padding: 12 }} />
              </label>
            )}
            {selectedTool.name === "Watermark PDF" && (
              <label style={{ display: "grid", gap: 8, marginTop: 18, textAlign: "start" }}>
                Watermark text
                <input value={toolOption} onChange={e => setToolOption(e.target.value)} placeholder="CONFIDENTIAL" style={{ padding: 12 }} />
              </label>
            )}
            {selectedTool.name === "Crop PDF" && (
              <label style={{ display: "grid", gap: 8, marginTop: 18, textAlign: "start" }}>
                Crop margin (%)
                <input type="number" min="0" max="40" value={toolOption || "10"} onChange={e => setToolOption(e.target.value)} style={{ padding: 12 }} />
              </label>
            )}
            {selectedTool.name === "Resize PDF" && (
              <label style={{ display: "grid", gap: 8, marginTop: 18, textAlign: "start" }}>
                Page size
                <select value={toolOption || "A4"} onChange={e => setToolOption(e.target.value)} style={{ padding: 12 }}>
                  <option value="A4">A4</option><option value="Letter">Letter</option><option value="A5">A5</option>
                </select>
              </label>
            )}
            {["Remove Pages","Sign PDF","Edit PDF","Edit Metadata"].includes(selectedTool.name) && (
              <label style={{ display: "grid", gap: 8, marginTop: 18, textAlign: "start" }}>
                {selectedTool.name === "Remove Pages" ? "Pages to remove (e.g. 2,4-5)" : selectedTool.name === "Sign PDF" ? "Signature name or text" : selectedTool.name === "Edit PDF" ? "Text to add to first page" : "Document title"}
                <input value={toolOption} onChange={e => setToolOption(e.target.value)} placeholder={selectedTool.name === "Remove Pages" ? "2,4-5" : "Enter text"} style={{ padding: 12 }} />
              </label>
            )}
            {selectedTool.name === "Edit Metadata" && (
              <label style={{ display: "grid", gap: 8, marginTop: 12, textAlign: "start" }}>
                Author (optional)
                <input value={toolOption2} onChange={e => setToolOption2(e.target.value)} placeholder="Author name" style={{ padding: 12 }} />
              </label>
            )}
            {selectedTool.name === "Compare PDF" && (
              <label className="upload-button" style={{ marginTop: 18 }}>
                Choose second PDF
                <input type="file" accept=".pdf,application/pdf" onChange={e => { setCompareFile(Array.from(e.target.files || []).find(isPdf) || null); e.target.value = ""; }} />
              </label>
            )}
            {newToolFile && (
              <button type="button" className="upload-button" onClick={runNewTool}
                disabled={!!loading || (selectedTool.name === "Compare PDF" && !compareFile)} style={{ marginTop: 22, border: 0 }}>
                {loading === "new-tool" ? "Processing..." : selectedTool.name}
              </button>
            )}
            <ResultMessage result={newToolResult} error={newToolError}
              onAnother={() => { setNewToolFile(null); setNewToolResult(null); setNewToolError(""); }} />
              </>
            ) : (
              <div className="coming-soon-panel">
                <div className="upload-icon">{React.createElement(selectedTool.icon, { size: 36 })}</div>
                <h2>{getToolText(selectedTool, "name")}</h2>
                <p>This tool is being prepared. It will appear here when processing is ready.</p>
              </div>
            )}
          </section>
        )}

        {/* TOOLS */}
        <section className="tools-section" id="tools">
          <div className="tools-heading">
            <span className="eyebrow">KIVPDF TOOLKIT</span>
            <h2>All PDF tools</h2>
            <p>Choose a tool to get started, or search by name to find the right PDF task.</p>
          </div>
          <div className="categories" role="group" aria-label="Filter PDF tools">
            {toolCategories.map(category => (
              <button type="button" key={category} className={activeCategory === category ? "active" : ""}
                aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
                {category}
              </button>
            ))}
          </div>
          <div className="tools-search">
            <Search size={19} />
            <input type="text" placeholder="Search PDF tools..."
              value={toolSearch}
              onChange={event => setToolSearch(event.target.value)} />
            {toolSearch && (
              <button type="button" onClick={() => setToolSearch("")}>Clear</button>
            )}
          </div>

          <div
            className="tools-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 18,
              alignItems: "stretch"
            }}
          >
            {filteredTools.map(tool => {
              const Icon = tool.icon;

              return (
                <article
                  className="tool-card"
                  key={tool.name}
                  role="button"
                  tabIndex={0}
                  onClick={() => openTool(tool)}
                  onKeyDown={event => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openTool(tool);
                    }
                  }}
                  aria-disabled={!tool.active && !tool.ready}
                  style={{
                    cursor: tool.active || tool.ready ? "pointer" : "not-allowed",
                    opacity: !tool.active && !tool.ready ? 0.58 : 1,
                    minWidth: 0,
                    minHeight: 205,
                    height: "100%",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    padding: 20,
                    borderRadius: 14
                  }}
                >
                  <div className="tool-icon">
                    <Icon size={23} />
                  </div>

                  <h3 style={{
                    width: "100%",
                    minHeight: 28,
                    marginBottom: 8
                  }}>
                    {getToolText(tool, "name")}
                  </h3>
                  <span style={{
                    display: "inline-flex",
                    alignItems: "center",
                    borderRadius: 999,
                    padding: "4px 9px",
                    marginBottom: 10,
                    fontSize: 11,
                    fontWeight: 700,
                    background: tool.active || tool.ready ? "#eaf7ef" : "#f1f1f1",
                    color: tool.active || tool.ready ? "#187044" : "#777"
                  }}>
                    {tool.active || tool.ready ? "Available" : "Coming soon"}
                  </span>

                  <p style={{
                    width: "100%",
                    flex: 1,
                    marginTop: 0,
                    marginBottom: 15,
                    lineHeight: 1.6
                  }}>
                    {getToolText(tool, "desc")}
                  </p>

                  <span className="card-arrow" style={{
                    marginTop: "auto",
                    alignSelf: "flex-end"
                  }}>
                    <ArrowRight size={18} />
                  </span>
                </article>
              );
            })}
          </div>

          {filteredTools.length === 0 && (
            <p style={{ textAlign: "center", color: "#888", padding: 30 }}>
              No tools found. Try another search.
            </p>
          )}
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>

        {/* FEATURES */}
        <section className="features" id="features">
          <span className="eyebrow">WHY KIVPDF?</span>
          <h2>PDF work made effortless.</h2>
          <div className="feature-grid">
            <div>
              <ShieldCheck />
              <h3>Privacy First</h3>
              <p>Your documents deserve secure handling.</p>
            </div>
            <div>
              <Zap />
              <h3>Lightning Fast</h3>
              <p>Simple tools with a smooth experience.</p>
            </div>
            <div>
              <Globe />
              <h3>Anywhere Access</h3>
              <p>Use KivPDF on desktop, tablet, or mobile.</p>
            </div>
          </div>
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>
      </main>

      <footer id="about">
        <a className="logo footer-logo" href="#">
          <img src="/logo.JPEG" alt="KivPDF" className="logo-image" />
        </a>
        <p>Simple PDF tools for everyone.</p>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} KivPDF. All rights reserved.</span>
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>

      <style>{`
        @keyframes kivMenuSlide {
          from {
            transform: translateX(100%);
            opacity: 0.7;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        .language-picker { position: relative; z-index: 1002; }
        .language-trigger { display: inline-flex; align-items: center; gap: 7px; padding: 10px 12px; border: 1px solid #dedede; border-radius: 10px; background: #fff; color: #222; font: inherit; font-weight: 650; cursor: pointer; }
        .language-trigger:hover { background: #f5f5f5; }
        .language-backdrop { position: fixed; inset: 0; z-index: 1000; border: 0; background: transparent; cursor: default; }
        .language-dropdown { position: absolute; top: calc(100% + 12px); right: 0; z-index: 1003; width: min(510px, calc(100vw - 28px)); padding: 17px; border: 1px solid #e5e5e5; border-radius: 16px; background: #fff; box-shadow: 0 18px 55px rgba(0,0,0,.16); }
        .language-dropdown-title { margin: 0 0 12px; color: #171717; font-size: 14px; font-weight: 750; }
        .language-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(13, auto); grid-auto-flow: column; gap: 4px 8px; max-height: min(65vh, 520px); overflow-y: auto; }
        .language-option { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; padding: 10px 9px; border: 1px solid transparent; border-radius: 8px; background: #fff; color: #333; text-align: left; font: inherit; font-size: 13px; cursor: pointer; }
        .language-option:hover { background: #f5f5f5; }
        .language-option.selected { border-color: #d4d4d4; background: #f1f1f1; color: #111; font-weight: 750; }
        @media (max-width: 700px) {
          .language-picker { margin-left: auto; margin-right: 8px; }
          .language-trigger { padding: 9px; }
          .language-trigger span { display: none; }
          .language-dropdown { position: fixed; top: 74px; right: 12px; }
        }

        html {
          scroll-behavior: smooth;
        }

        .tools-grid {
          width: 100%;
        }

        .tool-card {
          box-sizing: border-box;
          min-width: 0;
        }

        @media (max-width: 600px) {
          .tools-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 12px !important;
          }

          .tool-card {
            min-height: 190px !important;
            padding: 14px !important;
          }

          .tool-card h3 {
            font-size: 15px;
          }

          .tool-card p {
            font-size: 13px;
          }
        }

        @media (max-width: 360px) {
          .tools-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
