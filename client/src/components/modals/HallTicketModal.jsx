import React, { useRef, useState } from 'react';
import { X, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import logo from '../../assets/logo-2.jpeg';
import bglrgmLogo from '../../assets/BGLRGM_logo.png';
import logoRGModern from '../../assets/RG-MODERN-COMMUNITY-COLLEGE.png';
import logoRGAcademy from '../../assets/RG-Academy.png';
import logoUnicarewell from '../../assets/UNICAREWELL.png';
import logoVocational from '../../assets/CVESW.png';

const HallTicketModal = ({ students, exam, template = 'rg_modern', onClose }) => {
  const printRef = useRef();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState(template);

  const handlePrint = () => {
    const printContent = printRef.current;
    const styleTags = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(el => el.outerHTML)
      .join('\n');

    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <html>
        <head>
          <title>Print Hall Tickets</title>
          ${styleTags}
          <style>
            @page { size: A4; margin: 6mm; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #fff; color: #000; }
            .hall-ticket-container { padding: 0; border: 2px solid #000; box-sizing: border-box; position: relative; page-break-inside: avoid; break-inside: avoid; display: flex; flex-direction: column; min-height: 280mm; max-height: 282mm; }
            .hall-ticket-instructions { flex: 1; display: flex; flex-direction: column; justify-content: flex-start; }
            
            @media print {
              body { background: #fff !important; -webkit-print-color-adjust: exact; }
              button { display: none; }
              .hall-ticket-container { border: 2px solid #000 !important; padding: 0 !important; page-break-inside: avoid; break-inside: avoid; min-height: 280mm !important; max-height: 282mm !important; display: flex !important; flex-direction: column !important; }
              .hall-ticket-instructions { flex: 1 !important; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    doc.close();

    iframe.contentWindow.focus();
    setTimeout(() => {
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 750);
  };

  const instructions = [
    "Candidates will not be permitted to take the exam, if they arrive 10 minutes after the commencement of the exam. Candidates will not be allowed to leave the examination hall till the examination is over.",
    "Candidates will not be permitted to appear for the exam without the valid hall ticket, identity card. Candidates are advised to check that all information on the hall ticket are correct.",
    "If your photo is not available in the Hall Ticket or if your photo is not clear, please paste the recent stamp size photograph in this Hall Ticket.",
    "Candidates should bring the valid original photo ID proof (Voter ID / Aadhar Card / Pan Card / Driving License / Passport / Photo ID issued by any Govt. Organization) to the examination Centre.",
    "In case of candidates who have changed their names, they will be allowed only if they produce original Gazette Notification / Registered Marriage Certificate.",
    "The name of the candidate in the original ID proof brought for verification should exactly match with the name given in the hall ticket.",
    "The hall ticket is not transferable Impersonation is a legally punishable offence.",
    "Calculator, Log Table, Mobile Phone, Bluetooth or any other Electronic Communication Devices are strictly prohibited inside the examination hall. The institution is not responsible for any of your belongings.",
    "In case of any discrepancy, Institution's decision will be final."
  ];

  const renderTicket = (student, index, isPrint = false) => {
    if (!student) return null;
    const courseTitle = student.enrolledCourses?.[0]?.course?.title || exam?.course?.title || "N/A";

    return (
      <div key={student._id || index} style={{ pageBreakAfter: index === students.length - 1 ? 'auto' : 'always' }}>
        <div className="hall-ticket-container bg-white text-black flex flex-col min-h-[280mm] shadow-md" style={{ border: '2px solid #000', padding: '0' }}>

          {/* Header */}
        {selectedTemplate === 'bglrgm' ? (
          <div className="flex items-center border-b-2 border-black px-3 py-2.5 mb-0">
            <div className="w-20 shrink-0 flex items-center justify-center">
              <img src={bglrgmLogo} alt="BGLRGM Logo" className="w-20 h-auto object-contain translate-x-2" />
            </div>
            <div className="flex-1 text-center overflow-hidden px-1">
              <h1 className="text-[#1e3a8a] text-[19px] sm:text-[20px] font-black m-0 leading-snug uppercase whitespace-nowrap tracking-tight" style={{ fontFamily: 'Times New Roman, serif' }}>
                BGLRGM Institute Of Vocational Education Training
              </h1>
              <div className="text-sm font-bold mt-1 uppercase text-[#1e3a8a]">
                EXAM HALL TICKET DEC 2026
              </div>
            </div>
          </div>
        ) : ['rgmtn', 'dr_rg_academy', 'unicarewel', 'vocational_council'].includes(selectedTemplate) ? (
          <div className="flex items-center border-b-2 border-black px-3 py-2.5 mb-0">
            <div className="w-20 shrink-0 flex items-center justify-center">
              <img
                src={
                  selectedTemplate === 'rgmtn' ? logoRGModern :
                  selectedTemplate === 'dr_rg_academy' ? logoRGAcademy :
                  selectedTemplate === 'unicarewel' ? logoUnicarewell :
                  logoVocational
                }
                alt="Logo"
                className="w-20 h-auto object-contain translate-x-2"
              />
            </div>
            <div className="flex-1 text-center overflow-hidden px-1">
              <h1 className="text-[#1e3a8a] text-[19px] sm:text-[20px] font-black m-0 leading-snug uppercase whitespace-nowrap tracking-tight" style={{ fontFamily: 'Times New Roman, serif' }}>
                {selectedTemplate === 'rgmtn' ? 'RGMTN Institute Of Hospitality Management' :
                 selectedTemplate === 'dr_rg_academy' ? 'Dr.R.G Academy' :
                 selectedTemplate === 'unicarewel' ? 'UNICAREWEL Global Education & Career Solutions' :
                 'VOCATIONAL COUNCIL'}
              </h1>
              <div className="text-sm font-bold mt-1 uppercase text-[#1e3a8a]">
                EXAM HALL TICKET DEC 2026
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center border-b-2 border-black px-4 py-2 mb-0">
            <div className="w-32 text-center p-2">
              <img src={logo} alt="Logo" className="w-24 h-auto mx-auto" />
            </div>
            <div className="flex-1 text-center overflow-hidden">
              <h1 className="text-[#1e3a8a] text-2xl sm:text-3xl font-bold m-0 whitespace-nowrap" style={{ fontFamily: 'Times New Roman, serif' }}>
                RG MODERN COMMUNITY COLLEGE
              </h1>
              <div className="text-[11px] font-bold mt-1 text-[#1e3a8a]">Managed By - R.G MODERN EDUCATIONAL AND CHARITABLE TRUST - (RGMECT)</div>
              <div className="text-[10px] mt-1 text-[#1e3a8a] max-w-lg mx-auto">No: 21, 3rd Floor, 9th Main, 6th Cross, RK Layout – 2nd Stage, Padmanabha Nagar, Bengaluru – 560070, Karnataka. Email : rgmect@gmail.com</div>
              <div className="text-lg font-bold mt-2 uppercase text-[#1e3a8a]">
                EXAM HALL TICKET – {exam?.name || "N/A"}
              </div>
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="flex border-b-2 border-black">
          <div className="flex-1 p-3 border-r-2 border-black text-[14px] leading-snug font-semibold">
            <div className="grid grid-cols-[130px_10px_1fr] gap-1 items-baseline">
              <div className="text-[#1e3a8a]">Candidate Name</div>
              <div className="text-[#1e3a8a]">:</div>
              <div className="uppercase font-bold text-black">{student.studentNameEnglish}</div>

              <div className="text-[#1e3a8a]">Enrolment No</div>
              <div className="text-[#1e3a8a]">:</div>
              <div className="text-black">{student.studentId}</div>

              <div className="text-[#1e3a8a]">Programme</div>
              <div className="text-[#1e3a8a]">:</div>
              <div className="uppercase text-black">{courseTitle}</div>

              <div className="text-[#1e3a8a]">Exam Centre</div>
              <div className="text-[#1e3a8a]">:</div>
              <div className="uppercase font-bold text-black">{exam?.centers?.[0]?.name || "N/A"}</div>
            </div>
          </div>
          <div className="w-[210px] p-3 flex flex-col items-center justify-center text-center text-[13px] text-[#1e3a8a] font-semibold">
            <div className="h-20 w-16 border-2 border-dashed border-slate-300 mb-2 flex items-center justify-center text-xs text-slate-400">Photo</div>
            <div className="leading-tight">Signature of Candidate<br />(In front of Invigilator)</div>
          </div>
        </div>

        {/* Timetable Table */}
        <table className="w-full border-collapse" style={{ border: 'none', marginTop: '0px' }}>
          <thead>
            <tr>
              <th className="border-2 border-black border-t-0 border-l-0 py-1.5 px-2 text-center w-12 text-[#1e3a8a] text-xs leading-tight">S.NO</th>
              <th className="border-2 border-black border-t-0 py-1.5 px-2 text-center w-24 text-[#1e3a8a] text-xs leading-tight">DATE OF<br />EXAM</th>
              <th className="border-2 border-black border-t-0 py-1.5 px-2 text-center w-28 text-[#1e3a8a] text-xs leading-tight">SUBJECT<br />CODE</th>
              <th className="border-2 border-black border-t-0 py-1.5 px-2 text-center text-[#1e3a8a] text-xs leading-tight">TITLE OF THE PAPER</th>
              <th className="border-2 border-black border-t-0 border-r-0 py-1.5 px-2 text-center w-36 text-[#1e3a8a] text-xs leading-tight">INVIGILATOR<br />SIGNATURE</th>
            </tr>
          </thead>
          <tbody>
            {exam?.subjects?.map((subConfig, subIdx) => {
              const dateStr = subConfig.date ? new Date(subConfig.date).toLocaleDateString('en-GB').replace(/\//g, '-') : "N/A";
              return (
                <tr key={subIdx} className="h-10">
                  <td className="border-2 border-black border-l-0 py-1 px-2 text-center text-black font-bold text-xs leading-tight">{subIdx + 1}</td>
                  <td className="border-2 border-black py-1 px-2 text-center text-black font-bold text-xs leading-tight">{dateStr}</td>
                  <td className="border-2 border-black py-1 px-2 text-center text-black uppercase font-bold text-xs leading-tight">{subConfig.subject?.code || "N/A"}</td>
                  <td className="border-2 border-black py-1 px-2 text-left text-black uppercase font-bold pl-3 text-xs leading-tight">{subConfig.subject?.name || "N/A"}</td>
                  <td className="border-2 border-black border-r-0 py-1 px-2"></td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Footer Box */}
        <div className="p-3 flex justify-between items-end font-bold text-[14px] text-[#1e3a8a]">
          <div className="leading-relaxed">

          </div>
          <div className="pr-12 pt-10 text-black font-semibold">
            Examiner Signature
          </div>
        </div>

        {/* Instructions */}
        <div className="hall-ticket-instructions border-t-2 border-black p-3 flex-1">
          <div className="font-bold text-[14px] mb-1.5 text-[#1e3a8a]">Instructions to the Candidates:</div>
          <ul className="list-disc pl-5 text-[10.5px] text-justify leading-snug text-[#1e3a8a] space-y-0.5">
            {instructions.map((inst, i) => (
              <li key={i}>{inst}</li>
            ))}
          </ul>
        </div>
      </div>
      </div>
    );
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleNext = () => {
    if (currentIndex < students.length - 1) setCurrentIndex(currentIndex + 1);
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-100 rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[95vh]">
        {/* Modal Header */}
        <div className="bg-white px-6 py-4 rounded-t-2xl border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Hall Tickets</h2>
            <p className="text-sm text-slate-500 font-medium">Viewing Student {currentIndex + 1} of {students?.length || 0}</p>
          </div>

          {/* Pagination Controls */}
          {students?.length > 1 && (
            <div className="flex items-center gap-4 bg-slate-100 p-1.5 rounded-xl">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="p-2 rounded-lg bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-sm"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="font-bold text-slate-700 text-sm w-12 text-center">
                {currentIndex + 1} / {students.length}
              </span>
              <button
                onClick={handleNext}
                disabled={currentIndex === students.length - 1}
                className="p-2 rounded-lg bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-sm"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Template:</label>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="rg_modern">RG Modern Community</option>
                <option value="bglrgm">BGLRGM</option>
                <option value="rgmtn">RGMTN</option>
                <option value="dr_rg_academy">Dr.R.G Academy</option>
                <option value="unicarewel">UNICAREWEL</option>
                <option value="vocational_council">Vocational Council</option>
              </select>
            </div>
            <button
              onClick={handlePrint}
              className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20 font-bold"
            >
              <Printer size={18} /> Print All ({students?.length || 0})
            </button>
            <button onClick={onClose} className="p-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Modal Body with Display Content */}
        <div className="overflow-y-auto p-6 sm:p-8 flex flex-col gap-8 items-center bg-slate-200">
          <div className="w-full max-w-[210mm] bg-white p-[6mm] shadow-xl">
            {students?.length > 0 && renderTicket(students[currentIndex], currentIndex)}
          </div>
        </div>

        {/* Hidden Print Content */}
        <div style={{ display: 'none' }}>
          <div ref={printRef}>
            {students?.map((student, index) => renderTicket(student, index, true))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HallTicketModal;
