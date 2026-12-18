import React from 'react';
import { Eye, CheckCircle2 } from 'lucide-react';
import MarksheetModal from '../modals/MarksheetModal';
import logoRGModern from '../../assets/logo-2.jpeg';
import bglrgmLogo from '../../assets/BGLRGM_logo.png';
import logoRgmtn from '../../assets/RG-MODERN-COMMUNITY-COLLEGE.png';
import logoRGAcademy from '../../assets/RG-Academy.png';
import logoUnicarewell from '../../assets/UNICAREWELL.png';
import logoVocational from '../../assets/CVESW.png';

const getHallTicketPreviewMeta = (id) => {
  switch (id) {
    case 'bglrgm':
      return { logo: bglrgmLogo, title: 'BGLRGM Institute Of Vocational Education Training' };
    case 'rgmtn':
      return { logo: logoRgmtn, title: 'RGMTN Institute Of Hospitality Management' };
    case 'dr_rg_academy':
      return { logo: logoRGAcademy, title: 'Dr.R.G Academy' };
    case 'unicarewel':
      return { logo: logoUnicarewell, title: 'UNICAREWEL Global Education & Career Solutions' };
    case 'vocational_council':
      return { logo: logoVocational, title: 'VOCATIONAL COUNCIL' };
    default:
      return { logo: logoRGModern, title: 'RG MODERN COMMUNITY COLLEGE' };
  }
};

const TemplateSelector = ({ templates, selectedTemplate, onSelect, onPreview, onSubmit, onBack, isSaving, mode = 'marksheet' }) => {
  const isHallTicket = mode === 'hall-ticket';
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-10 relative">
        <button 
          onClick={onBack}
          className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 font-bold bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition-colors"
        >
          ← Back
        </button>
        <h2 className="text-3xl font-black text-slate-900 mb-3">
          {isHallTicket ? 'Choose Hall Ticket Template' : 'Choose Marksheet Template'}
        </h2>
        <p className="text-slate-500 max-w-2xl mx-auto">
          {isHallTicket
            ? 'Select the design template you want to use for generating the hall tickets. You can preview how the hall ticket will look before finalizing.'
            : 'Select the design template you want to use for generating the marksheets. You can preview how the data will look before finalizing the upload.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-6 justify-center">
        {templates.map(t => {
          const isSelected = selectedTemplate === t.id;
          return (
            <div 
              key={t.id}
              onClick={() => onSelect(t.id)}
              className={`relative bg-white rounded-3xl overflow-hidden cursor-pointer transition-all duration-300 border-2 w-[320px]
                ${isSelected ? 'border-brand-600 shadow-[0_0_30px_rgba(220,38,38,0.15)] scale-[1.02] z-10' : 'border-transparent shadow-md hover:shadow-xl hover:scale-[1.01] hover:border-slate-200'}
              `}
            >
              {/* Template Card Header/Mockup */}
              <div className="h-64 bg-slate-50 border-b border-slate-100 flex flex-col items-center justify-center p-4 relative group">
                <div className="w-full h-full relative overflow-hidden bg-white shadow-sm border border-slate-200 rounded-lg flex items-center justify-center pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
                  <div className="absolute top-1/2 left-1/2" style={{ transform: 'translate(-50%, -50%) scale(0.18)', width: '800px', transformOrigin: 'center center' }}>
                    {isHallTicket ? (() => {
                      const meta = getHallTicketPreviewMeta(t.id);
                      return (
                        <div className="bg-white text-black border-2 border-black w-[790px] min-h-[1050px] flex flex-col">
                          <div className="flex items-center border-b-2 border-black px-4 py-4">
                            <div className="w-24 shrink-0 flex items-center justify-center">
                              <img src={meta.logo} alt={meta.title} className="w-20 h-20 object-contain" />
                            </div>
                            <div className="flex-1 text-center px-2">
                              <h1 className="text-[#1e3a8a] text-2xl font-black uppercase tracking-tight" style={{ fontFamily: 'Times New Roman, serif' }}>
                                {meta.title}
                              </h1>
                              <div className="text-base font-bold mt-1 uppercase text-[#1e3a8a]">
                                EXAM HALL TICKET DEC 2026
                              </div>
                            </div>
                          </div>
                          <div className="flex border-b-2 border-black">
                            <div className="flex-1 p-4 border-r-2 border-black text-base font-semibold space-y-2 text-[#1e3a8a]">
                              <div>Candidate Name : <span className="text-black font-bold">JOHN DOE</span></div>
                              <div>Enrolment No : <span className="text-black">2026AVD001</span></div>
                              <div>Programme : <span className="text-black">DIPLOMA IN NURSING</span></div>
                              <div>Exam Centre : <span className="text-black font-bold">BENGALURU</span></div>
                            </div>
                            <div className="w-48 p-4 flex flex-col items-center justify-center text-center text-sm text-[#1e3a8a] font-semibold">
                              <div className="h-24 w-20 border-2 border-dashed border-slate-300 mb-2 flex items-center justify-center text-xs text-slate-400">Photo</div>
                              <div>Signature of Candidate</div>
                            </div>
                          </div>
                          <table className="w-full border-collapse">
                            <thead>
                              <tr>
                                <th className="border-2 border-black border-t-0 border-l-0 p-2 text-center text-[#1e3a8a]">S.NO</th>
                                <th className="border-2 border-black border-t-0 p-2 text-center text-[#1e3a8a]">DATE</th>
                                <th className="border-2 border-black border-t-0 p-2 text-center text-[#1e3a8a]">CODE</th>
                                <th className="border-2 border-black border-t-0 p-2 text-center text-[#1e3a8a]">TITLE OF THE PAPER</th>
                                <th className="border-2 border-black border-t-0 border-r-0 p-2 text-center text-[#1e3a8a]">SIGN</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[1, 2, 3, 4].map(n => (
                                <tr key={n} className="h-12">
                                  <td className="border-2 border-black border-l-0 p-2 text-center font-bold">{n}</td>
                                  <td className="border-2 border-black p-2 text-center font-bold">14-12-2026</td>
                                  <td className="border-2 border-black p-2 text-center font-bold">SUB0{n}</td>
                                  <td className="border-2 border-black p-2 font-bold">SUBJECT PAPER {n}</td>
                                  <td className="border-2 border-black border-r-0 p-2"></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <div className="p-4 flex justify-end pt-14 font-semibold">Examiner Signature</div>
                          <div className="border-t-2 border-black p-4 flex-1 text-[10px] leading-snug text-[#1e3a8a]">
                            <div className="font-bold text-sm mb-1.5">Instructions to the Candidates:</div>
                            <ul className="list-disc pl-5 space-y-0.5 text-justify">
                              <li>Candidates will not be permitted to take the exam, if they arrive 10 minutes after the commencement of the exam. Candidates will not be allowed to leave the examination hall till the examination is over.</li>
                              <li>Candidates will not be permitted to appear for the exam without the valid hall ticket, identity card. Candidates are advised to check that all information on the hall ticket are correct.</li>
                              <li>If your photo is not available in the Hall Ticket or if your photo is not clear, please paste the recent stamp size photograph in this Hall Ticket.</li>
                              <li>Candidates should bring the valid original photo ID proof (Voter ID / Aadhar Card / Pan Card / Driving License / Passport / Photo ID issued by any Govt. Organization) to the examination Centre.</li>
                              <li>In case of candidates who have changed their names, they will be allowed only if they produce original Gazette Notification / Registered Marriage Certificate.</li>
                              <li>The name of the candidate in the original ID proof brought for verification should exactly match with the name given in the hall ticket.</li>
                              <li>The hall ticket is not transferable Impersonation is a legally punishable offence.</li>
                              <li>Calculator, Log Table, Mobile Phone, Bluetooth or any other Electronic Communication Devices are strictly prohibited inside the examination hall. The institution is not responsible for any of your belongings.</li>
                              <li>In case of any discrepancy, Institution's decision will be final.</li>
                            </ul>
                          </div>
                        </div>
                      );
                    })() : (
                      <MarksheetModal 
                        inline={true} 
                        data={{
                          student: { studentId: "DR/2023/001", studentNameEnglish: "JOHN DOE", dob: "2000-01-01" },
                          course: { title: "DIPLOMA IN COMPUTER APPLICATIONS" },
                          semester: 1,
                          templateId: t.id,
                          marks: [
                            { subject: { code: "DCA01", name: "FUNDAMENTALS OF IT" }, theoryMark: 65, internalMark: 18, practicalMark: 0 },
                            { subject: { code: "DCA02", name: "MS OFFICE" }, theoryMark: 55, internalMark: 15, practicalMark: 0 },
                            { subject: { code: "DCA03", name: "PROGRAMMING IN C" }, theoryMark: 60, internalMark: 17, practicalMark: 0 }
                          ]
                        }}
                        template={{ id: t.id }}
                      />
                    )}
                  </div>
                </div>

                {/* Preview Overlay */}
                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                  <button 
                    onClick={(e) => { e.stopPropagation(); onPreview(t.id); }}
                    className="bg-white text-slate-900 font-bold px-4 py-2 rounded-xl shadow-lg flex items-center gap-2 hover:bg-brand-50 hover:text-brand-700 transition-colors transform translate-y-4 group-hover:translate-y-0 duration-300"
                  >
                    <Eye size={18} /> Preview
                  </button>
                </div>
              </div>

              {/* Template Info */}
              <div className="p-5 flex justify-between items-center bg-white">
                <div>
                  <h3 className="font-bold text-slate-800 text-[15px]">{t.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Template ID: {t.id}</p>
                </div>
                <div className={`h-6 w-6 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-300'}`}>
                  <CheckCircle2 size={16} className={isSelected ? 'block' : 'hidden'} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-6 border-t border-slate-100">
        <button 
          onClick={onSubmit}
          disabled={!selectedTemplate || isSaving}
          className="bg-brand-600 text-white px-8 py-3.5 rounded-2xl font-black shadow-xl shadow-brand-600/20 hover:bg-brand-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSaving ? (
            <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {isHallTicket ? 'Generating...' : 'Uploading...'}</>
          ) : (
            isHallTicket ? 'Confirm & Generate Hall Tickets' : 'Confirm & Upload Result'
          )}
        </button>
      </div>
    </div>
  );
};

export default TemplateSelector;
