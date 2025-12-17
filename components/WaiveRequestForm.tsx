import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { Product, DocumentItem, SubmissionData } from '../types';
import { X, ArrowRight, CheckCircle, FileText, Download } from 'lucide-react';
import html2canvas from 'html2canvas';

// --- Local Constants & Helpers ---

const REGION_CITIES: Record<string, string[]> = {
  "الرياض": ["الرياض","الدرعية","الخرج","الدوادمي","المجمعة","القويعية","وادي الدواسر","الزلفي","شقراء","حوطة بني تميم","الأفلاج","السليل","ضرما","المزاحمية"],
  "مكة المكرمة": ["مكة المكرمة","جدة","الطائف","رابغ","خليص","الليث","القنفذة","العرضيات","الكامل"],
  "المدينة": ["المدينة المنورة","ينبع","العلا","بدر","الحناكية","خيبر"],
  "القصيم": ["بريدة","عنيزة","الرس","البكيرية","البدائع","المذنب","عيون الجواء","رياض الخبراء"],
  "الشرقية": ["الدمام","الخبر","الظهران","القطيف","الأحساء","الجبيل","الخفجي","حفر الباطن","بقيق","رأس تنورة"],
  "عسير": ["أبها","خميس مشيط","بيشة","محايل عسير","النماص","رجال ألمع"],
  "تبوك": ["تبوك","الوجه","ضباء","تيماء","أملج","حقل"],
  "حائل": ["حائل","بقعاء","الغزالة","الشنان"],
  "الحدود الشمالية": ["عرعر","رفحاء","طريف","العويقلية"],
  "جازان": ["جيزان","صبيا","أبو عريش","صامطة","بيش","الدرب"],
  "نجران": ["نجران","شرورة","حبونا","بدر الجنوب"],
  "الباحة": ["الباحة","بلجرشي","المندق","المخواة"],
  "الجوف": ["سكاكا","القريات","دومة الجندل","طبرجل"]
};

// --- Local Components ---

// 1. SignatureCanvas Component
export interface SignatureCanvasHandle {
  toDataURL: () => string;
  isEmpty: () => boolean;
  clear: () => void;
}

const SignatureCanvas = forwardRef<SignatureCanvasHandle, React.CanvasHTMLAttributes<HTMLCanvasElement>>((props, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);

  useImperativeHandle(ref, () => ({
    toDataURL: () => canvasRef.current?.toDataURL() || '',
    isEmpty: () => isEmpty,
    clear: () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setIsEmpty(true);
      }
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0000FF';
    }

    const resizeCanvas = () => {
       const parent = canvas.parentElement;
       if(parent) {
         canvas.width = parent.clientWidth;
         canvas.height = parent.clientHeight || 130;
         if (ctx) {
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#0000FF';
         }
       }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setIsEmpty(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    
    e.preventDefault(); 
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
      {...props}
    />
  );
});

// 2. Modal Component
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white rounded-[20px] shadow-2xl flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
         <div className="flex items-center justify-between p-4 border-b border-gray-100">
           <div className="flex items-center gap-2 text-brand">
             <FileText size={18} className="text-gold" />
             <h3 className="text-[16px] font-bold">{title}</h3>
           </div>
           <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition-colors">
             <X size={18} className="text-muted" />
           </button>
         </div>
         <div className="overflow-y-auto p-6 text-[13px] leading-7 text-gray-600 whitespace-pre-wrap">
           {children}
         </div>
         <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-[20px] flex justify-end">
           <button onClick={onClose} className="px-6 py-2 rounded-full bg-white border border-gray-200 text-brand font-bold text-[12px] hover:bg-gray-50">
             إغلاق
           </button>
         </div>
      </div>
    </div>
  );
};

// 3. SuccessCard Component
const SuccessCard: React.FC<{ data: SubmissionData }> = ({ data }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const downloadCard = async () => {
    if (!cardRef.current) return;
    setIsDownloading(true);

    try {
      const scale = window.innerWidth < 640 ? 4 : 3;
      const canvas = await html2canvas(cardRef.current, {
        scale: scale,
        backgroundColor: null,
        useCORS: true,
        logging: false,
        allowTaint: true,
      });
      const image = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = image;
      link.download = `Waiver-Card-${data.requestId}.png`;
      link.click();
    } catch (err) {
      console.error("Error generating image:", err);
      alert("حدث خطأ أثناء حفظ البطاقة.");
    } finally {
      setIsDownloading(false);
    }
  };

  const fullName = `${data.firstName} ${data.middleName} ${data.lastName}`;

  return (
    <div className="flex flex-col items-center justify-center space-y-6 md:space-y-8 animate-[fadeIn_0.5s_ease-out]">
      <div className="text-center space-y-2 px-4">
        <div className="inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-full bg-green-100 text-green-600 mb-2 md:mb-4 shadow-sm">
          <CheckCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-brand">تم إرسال الطلب بنجاح</h2>
        <p className="text-muted text-xs md:text-sm max-w-md mx-auto leading-relaxed">
          تم استلام طلب الإعفاء الخاص بك. يمكنك حفظ البطاقة أدناه كمرجع رقمي للطلب.
        </p>
      </div>

      <div className="w-full px-4 flex justify-center">
        <div 
          ref={cardRef}
          className="w-full max-w-[600px] aspect-[1.7/1] bg-[#1a0321] rounded-[16px] md:rounded-[24px] overflow-hidden relative shadow-2xl font-tajawal text-white select-none mx-auto"
          style={{ background: 'linear-gradient(135deg, #2A0535 0%, #15021B 100%)' }}
        >
            <div className="absolute top-0 right-0 w-[45%] h-[65%] bg-white/5 rounded-full blur-[50px] md:blur-[90px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[35%] h-[55%] bg-[#C7A969]/10 rounded-full blur-[40px] md:blur-[70px] translate-y-1/3 -translate-x-1/3 pointer-events-none"></div>

            <div className="absolute top-5 left-5 right-5 md:top-8 md:left-8 md:right-8 flex justify-between items-center">
                <div className="px-4 py-1.5 md:px-6 md:py-2 border border-[#C7A969] rounded-full bg-[#C7A969]/10 backdrop-blur-sm">
                    <span className="text-[#C7A969] text-[11px] md:text-[15px] font-bold whitespace-nowrap tracking-wide block pt-0.5">بطاقة طلب إعفاء</span>
                </div>
                <div className="text-left select-none">
                    <h1 className="text-[#C7A969] text-[17px] md:text-2xl font-bold tracking-widest opacity-90 leading-none mb-0.5">RIFANIS</h1>
                    <h2 className="text-white text-[11px] md:text-[15px] font-bold tracking-[0.2em] opacity-80 leading-none">FINANCIAL</h2>
                </div>
            </div>

            <div className="absolute top-[34%] right-5 md:right-8 text-right">
                <span className="block text-[#C7A969] text-[10px] md:text-sm font-bold mb-1.5 md:mb-2.5 tracking-wide opacity-80 pr-5 md:pr-7">رقم الطلب</span>
                <div className="border border-[#C7A969]/40 bg-white/5 backdrop-blur-md rounded-xl md:rounded-2xl py-2 px-5 md:py-3 md:px-7 shadow-[0_0_20px_rgba(199,169,105,0.15)] inline-block">
                    <span className="text-[14px] md:text-[22px] font-bold tracking-[0.15em] text-[#FFFDF7] font-mono dir-ltr block pt-0.5">{data.requestId}</span>
                </div>
            </div>

            <div className="absolute bottom-7 left-5 right-5 md:bottom-12 md:left-8 md:right-8">
                <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:gap-x-12 md:gap-y-10 text-right" dir="rtl">
                    <div className="flex flex-col group">
                        <span className="text-[#C7A969] text-[10px] md:text-sm font-bold mb-1.5 opacity-90 border-r-[2px] md:border-r-[3px] border-[#C7A969] pr-2.5 md:pr-3.5 leading-none">الاسم الكامل</span>
                        <span className="text-white text-[13px] md:text-xl font-bold truncate pr-2.5 md:pr-3.5 leading-snug">{fullName}</span>
                    </div>
                    <div className="flex flex-col text-left items-end group" dir="ltr">
                        <span className="text-[#C7A969] text-[10px] md:text-sm font-bold mb-1.5 opacity-90 border-l-[2px] md:border-l-[3px] border-[#C7A969] pl-2.5 md:pl-3.5 leading-none">رقم الهوية</span>
                        <span className="text-white text-[13px] md:text-xl font-bold tracking-wider pl-2.5 md:pl-3.5 leading-snug font-mono">{data.nationalId}</span>
                    </div>
                    <div className="flex flex-col group">
                        <span className="text-[#C7A969] text-[10px] md:text-sm font-bold mb-1.5 opacity-90 border-r-[2px] md:border-r-[3px] border-[#C7A969] pr-2.5 md:pr-3.5 leading-none">رقم الجوال</span>
                        <span className="text-white text-[13px] md:text-xl font-bold tracking-wider dir-ltr truncate pr-2.5 md:pr-3.5 leading-snug font-mono">{data.mobile}</span>
                    </div>
                    <div className="flex flex-col text-left items-end group" dir="ltr">
                        <span className="text-[#C7A969] text-[10px] md:text-sm font-bold mb-1.5 opacity-90 border-l-[2px] md:border-l-[3px] border-[#C7A969] pl-2.5 md:pl-3.5 leading-none">تاريخ الطلب</span>
                        <span className="text-white text-[13px] md:text-xl font-bold tracking-wider pl-2.5 md:pl-3.5 leading-snug font-mono">{data.date}</span>
                    </div>
                </div>
            </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 md:gap-4 px-4 w-full">
        <a 
          href="/" 
          className="px-6 py-2.5 rounded-full border border-gray-200 text-gray-600 font-bold text-xs md:text-sm hover:bg-gray-50 transition-colors flex-1 md:flex-none text-center whitespace-nowrap"
        >
          عودة للرئيسية
        </a>
        <button 
          onClick={downloadCard}
          disabled={isDownloading}
          className="px-6 md:px-8 py-2.5 rounded-full bg-gradient-to-r from-[#C7A969] to-[#bfa05f] text-[#22042C] font-extrabold text-xs md:text-sm shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 flex-1 md:flex-none whitespace-nowrap"
        >
          {isDownloading ? (
             <>جاري الحفظ...</>
          ) : (
            <>
              <Download className="w-5 h-5" />
              حفظ البطاقة
            </>
          )}
        </button>
      </div>
    </div>
  );
};

// --- Provided Waiver Form Implementation ---

interface WaiverFormProps {
  onSuccess: (data: SubmissionData) => void;
}

const WaiverForm: React.FC<WaiverFormProps> = ({ onSuccess }) => {
  // State
  const [requestId, setRequestId] = useState('');
  const [region, setRegion] = useState('');
  const [products, setProducts] = useState<Product[]>([{ id: '1', type: '', amount: '' }]);
  const [documents, setDocuments] = useState<DocumentItem[]>([{ id: '1', type: '', file: null }]);
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Modal State
  const [activeModal, setActiveModal] = useState<'none' | 'auth' | 'terms'>('none');
  
  // Refs
  const signatureRef = useRef<SignatureCanvasHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  // Initialize Request ID
  useEffect(() => {
    const generateRequestId = () => {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yy = String(now.getFullYear()).slice(-2);
      const hh = String(now.getHours()).padStart(2, '0');
      const mi = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      const rand = Math.floor(100 + Math.random() * 900);
      return `RF-${dd}${mm}${yy}-${hh}${mi}${ss}-${rand}`;
    };
    
    const id = generateRequestId();
    setRequestId(id);
  }, []);

  // Calculate Total
  useEffect(() => {
    let total = 0;
    products.forEach(p => {
      const val = parseFloat(p.amount.replace(/,/g, ''));
      if (!isNaN(val)) total += val;
    });
    
    if (total > 0) {
      try {
        setTotalAmount(new Intl.NumberFormat('en-SA', { style: 'currency', currency: 'SAR' }).format(total));
      } catch {
        setTotalAmount(total.toFixed(2) + ' SAR');
      }
    } else {
      setTotalAmount('');
    }
  }, [products]);

  // Handlers
  const handleProductChange = (id: string, field: 'type' | 'amount', value: string) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const addProduct = () => {
    setProducts(prev => [...prev, { id: Date.now().toString(), type: '', amount: '' }]);
  };

  const removeProduct = (id: string) => {
    if (products.length > 1) {
      setProducts(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleDocumentChange = (id: string, field: 'type', value: string) => {
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d));
  };

  const addDocument = () => {
    setDocuments(prev => [...prev, { id: Date.now().toString(), type: '', file: null }]);
  };

  const removeDocument = (id: string) => {
    if (documents.length > 1) {
      setDocuments(prev => prev.filter(d => d.id !== id));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate Signature
    const sigData = signatureRef.current?.toDataURL();
    if (!sigData || signatureRef.current?.isEmpty()) {
      alert('يرجى التوقيع على صحة المعلومات قبل إرسال الطلب.');
      return;
    }

    if (!formRef.current) return;

    setIsSubmitting(true);

    try {
      const formData = new FormData(formRef.current);
      // Append signature manually if not handled by input ref automatically
      formData.set('signatureData', sigData);

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        // Prepare data for Success Page
        const submissionData: SubmissionData = {
          requestId: requestId,
          firstName: formData.get('firstName') as string,
          middleName: formData.get('middleName') as string,
          lastName: formData.get('lastName') as string,
          nationalId: formData.get('nationalId') as string,
          mobile: formData.get('mobile') as string,
          date: new Date().toLocaleDateString('en-GB')
        };
        onSuccess(submissionData);
      } else {
        alert("حدث خطأ أثناء الإرسال، يرجى المحاولة مرة أخرى.");
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error(error);
      alert("حدث خطأ في الاتصال.");
      setIsSubmitting(false);
    }
  };

  const inputClass = "w-full p-[9px_11px] rounded-[14px] border border-[rgba(199,169,105,.7)] bg-white text-brand text-[13px] outline-none transition-all focus:border-gold focus:ring-1 focus:ring-[rgba(199,169,105,.6)] focus:bg-[#FFFEFA] placeholder-[#B0A8BD]";
  const labelClass = "text-[12px] font-bold text-brand block mb-1";
  const requiredClass = "after:content-['_*'] after:text-[#D33434]";
  const ghostBtnClass = "px-3 py-1.5 rounded-full text-[11px] font-bold text-brand bg-white border border-transparent hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

  // Content for Modals
  const AuthContent = (
    <div className="space-y-4">
      <p>أفوض أنا الموقع أدناه شركة ريفانس المالية وممثليها بالآتي:</p>
      <ul className="list-disc list-inside space-y-2 mr-2">
        <li>الاستعلام عن سجلي الائتماني لدى الشركة السعودية للمعلومات الائتمانية (سمة).</li>
        <li>التواصل مع جهة عملي للتحقق من البيانات الوظيفية والراتب إذا لزم الأمر.</li>
        <li>الاطلاع على الحسابات البنكية ذات الصلة بطلب الإعفاء لغرض التقييم المالي.</li>
        <li>مشاركة بياناتي مع الجهات التمويلية المعنية (البنوك) لغرض معالجة طلب الإعفاء أو الجدولة.</li>
      </ul>
      <p className="mt-4 text-xs text-muted">هذا التفويض يسري مفعوله من تاريخ تقديم الطلب وحتى انتهاء الغرض منه.</p>
    </div>
  );

  const TermsContent = (
    <div className="space-y-4">
      <p>بتقديم هذا الطلب، يقر العميل ويوافق على ما يلي:</p>
      <ol className="list-decimal list-inside space-y-2 mr-2">
        <li>صحة كافة البيانات والمستندات المرفقة، وتحمل المسؤولية القانونية الكاملة في حال ثبوت عدم صحتها.</li>
        <li>أن تقديم هذا الطلب لا يعني الموافقة النهائية على الإعفاء، وإنما هو طلب للدراسة والتقييم من قبل المختصين.</li>
        <li>يحق لريفانس المالية طلب مستندات إضافية لدعم الطلب إذا دعت الحاجة.</li>
        <li>تخضع جميع الطلبات للسياسات والأنظمة المعمول بها في المملكة العربية السعودية واللوائح الصادرة عن البنك المركزي السعودي.</li>
        <li>يتم التعامل مع كافة البيانات بسرية تامة وفقاً لسياسة الخصوصية وحماية البيانات.</li>
      </ol>
    </div>
  );

  return (
    <>
      <form 
        ref={formRef}
        id="waiverForm"
        className="bg-white rounded-[16px] border border-[rgba(199,169,105,.45)] p-[16px_14px_18px] shadow-[0_18px_45px_rgba(0,0,0,0.06)]"
        onSubmit={handleFormSubmit}
      >
        {/* Web3Forms Configuration */}
        <input type="hidden" name="access_key" value="0932dd66-854a-41aa-8b0e-c372589bd60a" />
        <input type="hidden" name="from_name" value="موقع ريفانس المالية" />
        <input type="hidden" name="subject" value="طلب إعفاء تمويلي جديد عبر موقع ريفانس المالية" />
        <input type="hidden" name="form_name" value="نموذج طلب الإعفاء - ريفانس" />
        
        {/* Hidden input for Signature Data URL */}
        <input type="hidden" name="signatureData" ref={signatureInputRef} />

        <h1 className="text-[18px] font-extrabold mb-2.5 text-brand">نموذج طلب الإعفاء</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Request ID */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>رقم الطلب</label>
            <input 
              type="text" 
              name="requestId" 
              value={requestId} 
              readOnly 
              className={`${inputClass} bg-gray-50 cursor-default`} 
            />
            <div className="text-[11px] text-muted mt-1">احفظ رقم الطلب لاستخدامه عند المتابعة مع ريفانس المالية.</div>
          </div>
          
          <div className="hidden md:block"></div>

          {/* Name */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>اسم العميل الثلاثي</label>
            <div className="flex gap-1.5">
              <input type="text" name="firstName" placeholder="الاسم الأول" required className={inputClass} />
              <input type="text" name="middleName" placeholder="الاسم الأوسط" required className={inputClass} />
              <input type="text" name="lastName" placeholder="الاسم الأخير" required className={inputClass} />
            </div>
          </div>

          {/* Age */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>العمر</label>
            <input type="number" name="age" min={18} max={100} placeholder="العمر بالسنوات" required className={inputClass} />
            <div className="text-[11px] text-muted mt-1">يُقبل فقط الأرقام من 18 إلى 100 سنة.</div>
          </div>

          {/* National ID */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>رقم الهوية الوطنية</label>
            <input type="number" name="nationalId" placeholder="10 أرقام" required className={inputClass} />
          </div>

          {/* Mobile */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>رقم الجوال</label>
            <input type="tel" name="mobile" placeholder="05XXXXXXXX" required className={inputClass} />
            <div className="text-[11px] text-muted mt-1">يرجى إدخال الجوال بصيغة سعودية صحيحة.</div>
          </div>

          {/* Region */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>المنطقة الإدارية</label>
            <select 
              name="region" 
              value={region} 
              onChange={(e) => setRegion(e.target.value)} 
              required 
              className={inputClass}
            >
              <option value="" disabled>اختر المنطقة</option>
              {Object.keys(REGION_CITIES).map(r => (
                <option key={r} value={r}>منطقة {r}</option>
              ))}
            </select>
          </div>

          {/* City */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>المدينة</label>
            <select name="city" required className={inputClass} disabled={!region}>
              <option value="" disabled>اختر المدينة</option>
              {region && REGION_CITIES[region]?.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Job Status */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>الحالة الوظيفية</label>
            <select name="jobStatus" required className={inputClass}>
              <option value="" disabled>اختر الحالة الوظيفية</option>
              <option value="موظف قطاع حكومي">موظف قطاع حكومي</option>
              <option value="موظف قطاع خاص">موظف قطاع خاص</option>
              <option value="متقاعد">متقاعد</option>
              <option value="ليس لدي عمل">ليس لدي عمل</option>
            </select>
          </div>

          {/* Financial Entity */}
          <div className="flex flex-col">
            <label className={`${labelClass} ${requiredClass}`}>الجهة المالية (البنك / المصرف)</label>
            <select name="financialEntity" required className={inputClass}>
              <option value="" disabled>اختر الجهة المالية</option>
              <option>البنك الأهلي السعودي (SNB)</option>
              <option>مصرف الراجحي</option>
              <option>بنك الرياض</option>
              <option>البنك السعودي البريطاني (ساب)</option>
              <option>البنك السعودي الفرنسي</option>
              <option>بنك البلاد</option>
              <option>بنك الجزيرة</option>
              <option>بنك الإنماء</option>
              <option>بنك الخليج الدولي - السعودية</option>
              <option>جهة تمويلية أخرى</option>
            </select>
          </div>
        </div>

        {/* Products Section */}
        <div className="mt-4">
          <div className="flex flex-col gap-1">
            <label className={`${labelClass} ${requiredClass}`}>المنتجات التمويلية المراد طلب الإعفاء منها</label>
            <div className="rounded-[16px] border border-[rgba(199,169,105,.6)] p-[10px_9px_12px] bg-gradient-to-b from-white via-[#FCFAF4] to-[#F7F2E6] shadow-inner">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-brand">تفاصيل المنتجات التمويلية</span>
                <button type="button" onClick={addProduct} className={ghostBtnClass}>+ إضافة منتج آخر</button>
              </div>
              
              <div className="flex flex-col gap-2">
                {products.map((prod, index) => (
                  <div key={prod.id} className="flex flex-wrap gap-2 items-end">
                    <div className="flex-1 min-w-[160px]">
                      <label className={`${labelClass} ${requiredClass} text-[11px]`}>نوع المنتج</label>
                      <select 
                        name="productType[]" 
                        required 
                        className={inputClass}
                        value={prod.type}
                        onChange={(e) => handleProductChange(prod.id, 'type', e.target.value)}
                      >
                        <option value="" disabled>اختر نوع المنتج</option>
                        <option value="تمويل شخصي">التمويل الشخصي</option>
                        <option value="تمويل عقاري">التمويل العقاري</option>
                        <option value="تمويل تأجيري">التمويل التأجيري</option>
                        <option value="منتج آخر">منتج آخر</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[140px]">
                      <label className={`${labelClass} ${requiredClass} text-[11px]`}>مبلغ المنتج (ريال سعودي SAR)</label>
                      <input 
                        type="number" 
                        name="productAmount[]" 
                        step="0.01" 
                        min="0" 
                        required 
                        className={inputClass}
                        value={prod.amount}
                        onChange={(e) => handleProductChange(prod.id, 'amount', e.target.value)}
                      />
                    </div>
                    <div className="flex-none pb-0.5">
                      <button 
                        type="button" 
                        onClick={() => removeProduct(prod.id)} 
                        disabled={products.length === 1}
                        className="text-red-500 hover:bg-red-50 p-2 rounded-lg text-xs font-bold disabled:text-gray-300"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col md:flex-row md:items-center gap-2 mt-3 pt-2 border-t border-gold/20">
                <div className="flex-1 max-w-[260px]">
                  <label className="text-[12px] font-bold text-brand block mb-1">مجموع مبالغ المنتجات</label>
                  <input 
                    type="text" 
                    readOnly 
                    value={totalAmount} 
                    className={`${inputClass} bg-[#FFFDF7] font-bold`} 
                  />
                </div>
                <span className="text-[11px] text-muted">يتم احتساب المجموع تلقائياً وعرضه بصيغة عملة SAR.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Case Summary */}
        <div className="mt-4">
          <div className="flex flex-col">
            <label className={labelClass}>ملخص ووصف الحالة بإيجاز</label>
            <textarea name="caseSummary" rows={3} className={inputClass}></textarea>
          </div>
        </div>

        {/* Documents */}
        <div className="mt-4">
          <div className="flex flex-col gap-1">
            <label className={labelClass}>المستندات الداعمة للطلب</label>
            <div className="rounded-[16px] border border-[rgba(199,169,105,.6)] p-[10px_9px_12px] bg-gradient-to-b from-white via-[#FCFAF4] to-[#F7F2E6] shadow-inner">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-brand">المستندات المرفقة</span>
                <button type="button" onClick={addDocument} className={ghostBtnClass}>+ إرفاق مستند آخر</button>
              </div>

              <div className="flex flex-col gap-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex flex-wrap gap-2 items-end">
                    <div className="flex-1 min-w-[170px]">
                      <label className={`${labelClass} text-[11px]`}>نوع المستند</label>
                      <select 
                        name="documentType[]" 
                        className={inputClass}
                        value={doc.type}
                        onChange={(e) => handleDocumentChange(doc.id, 'type', e.target.value)}
                      >
                        <option value="" disabled>اختر نوع المستند</option>
                        <option value="تقرير طبي">تقرير طبي</option>
                        <option value="قرار إنهاء خدمة">قرار إنهاء خدمة</option>
                        <option value="شهادة مدد وأجور">شهادة مدد وأجور</option>
                        <option value="خطاب تعريف راتب">خطاب تعريف راتب</option>
                        <option value="إثبات حالة صحية">إثبات حالة صحية</option>
                        <option value="مستند آخر">مستند آخر</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[210px]">
                      <label className={`${labelClass} text-[11px]`}>المرفق</label>
                      <input type="file" className="block w-full text-xs text-brand file:mr-2 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand/5 file:text-brand hover:file:bg-brand/10" accept=".pdf,.jpg,.jpeg,.png" />
                      <div className="text-[10px] text-muted mt-1">رفع المستندات اختياري.</div>
                    </div>
                    <div className="flex-none pb-0.5">
                      <button 
                        type="button" 
                        onClick={() => removeDocument(doc.id)} 
                        disabled={documents.length === 1}
                        className="text-red-500 hover:bg-red-50 p-2 rounded-lg text-xs font-bold disabled:text-gray-300"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Consents */}
        <div className="mt-4">
          <div className="flex flex-col gap-1">
            <label className={`${labelClass} ${requiredClass}`}>الموافقات</label>
            <div className="flex flex-col gap-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" name="approval_rifans" required className="mt-1 accent-brand" />
                <span className="text-[12px] leading-relaxed text-brand">
                  أوافق على <button type="button" onClick={() => setActiveModal('auth')} className="text-gold font-bold hover:underline mx-1">تفويض ريفانس المالية</button> بالاطلاع على البيانات والمعلومات ودراسة الحالة.
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" name="approval_terms" required className="mt-1 accent-brand" />
                <span className="text-[12px] leading-relaxed text-brand">
                  أوافق على <button type="button" onClick={() => setActiveModal('terms')} className="text-gold font-bold hover:underline mx-1">الشروط والأحكام</button> وأتعهد بصحة البيانات.
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" name="pledge_accuracy" required className="mt-1 accent-brand" />
                <span className="text-[12px] leading-relaxed text-brand">
                  أتعهد بصحة البيانات المدخلة.
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Signature */}
        <div className="mt-4">
          <div className="flex flex-col gap-1">
            <label className={`${labelClass} ${requiredClass}`}>التوقيع على صحة المعلومات</label>
            <small className="text-[11px] text-muted mb-1">يرجى التوقيع داخل المربع أدناه باستخدام الإصبع أو القلم الرقمي.</small>
            <div className="p-2 rounded-[12px] border border-[rgba(199,169,105,.6)] bg-white shadow-inner">
              <SignatureCanvas ref={signatureRef} className="w-full h-[130px] block touch-none cursor-crosshair" />
              <div className="flex justify-end mt-2">
                <button 
                  type="button" 
                  onClick={() => signatureRef.current?.clear()} 
                  className={ghostBtnClass}
                >
                  مسح التوقيع
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="mt-4 pt-3 border-t border-gold/30 flex flex-wrap justify-between items-center gap-4">
          <div className="text-[11px] text-muted max-w-[420px]">
            بالضغط على زر "إرسال الطلب" سيتم رفع بياناتك إلى فريق ريفانس المالية لدراسة طلب الإعفاء والتواصل معك.
          </div>
          <div className="flex items-center gap-2">
            <a href="https://rifanss.com" className="inline-flex items-center justify-center px-4 py-2 rounded-full border border-brand/20 bg-white text-brand text-[12px] font-bold hover:bg-gray-50 transition-transform active:scale-95">
              الصفحة الرئيسية
            </a>
            <button 
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-br from-gold to-[#f9e7b1] text-brand text-[13px] font-extrabold shadow-sm hover:shadow-md transition-transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'جاري الإرسال...' : 'إرسال الطلب'}
            </button>
          </div>
        </div>
      </form>

      {/* Modal Render */}
      <Modal 
        isOpen={activeModal !== 'none'} 
        onClose={() => setActiveModal('none')}
        title={activeModal === 'auth' ? "تفويض ريفانس المالية" : "الشروط والأحكام"}
      >
        {activeModal === 'auth' ? AuthContent : TermsContent}
      </Modal>
    </>
  );
};

// --- Main Exported Component Wrapper ---

const WaiveRequestForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [submittedData, setSubmittedData] = useState<SubmissionData | null>(null);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-[#F5F4FA] dark:bg-[#06010a] overflow-y-auto overflow-x-hidden animate-in slide-in-from-bottom duration-300 overscroll-none">
        
        {/* Top Bar */}
        <div className="sticky top-0 left-0 right-0 bg-white/80 dark:bg-black/80 backdrop-blur-md border-b border-gold/30 h-[60px] flex items-center justify-between px-4 z-50 shadow-sm">
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-brand dark:text-white transition-colors">
                <ArrowRight size={20} />
            </button>
            <span className="text-[14px] font-extrabold text-brand dark:text-white">نموذج طلب الإعفاء</span>
            <div className="w-10"></div> 
        </div>

        <div className="max-w-[980px] mx-auto px-4 py-6 pb-12">
            {submittedData ? (
                <SuccessCard data={submittedData} />
            ) : (
                <WaiverForm onSuccess={setSubmittedData} />
            )}
        </div>
    </div>
  );
};

export default WaiveRequestForm;