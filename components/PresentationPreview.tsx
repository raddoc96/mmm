
import React from 'react';
import { generateFullRevealHtmlPage } from '../utils/htmlGenerator'; 

interface PresentationPreviewProps {
  htmlContent: string | null; 
  chosenTheme: string | null;
}

const PresentationPreview: React.FC<PresentationPreviewProps> = ({ htmlContent, chosenTheme }) => {
  if (!htmlContent || !chosenTheme) {
    return <div className="text-center p-8 text-slate-400">No presentation content or theme to display.</div>;
  }

  const fullHtml = generateFullRevealHtmlPage(htmlContent, chosenTheme);

  return (
    <div className="aspect-video bg-[#101a23] rounded-lg border border-[#314d68] shadow-lg overflow-hidden">
      <iframe
        srcDoc={fullHtml}
        title="Presentation Preview"
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms" 
      />
    </div>
  );
};

export default PresentationPreview;