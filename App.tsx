
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { AppStep, InitialAIResponse, EnhancedAIResponse, UserProvidedImage, AISuggestedImage, SearchResultItem, AvailableModel } from './types';
import { GeminiService } from './services/geminiService'; 
import FileUpload from './components/FileUpload';
import NumberInput from './components/NumberInput';
import PresentationPreview from './components/PresentationPreview';
import ImageInputForm from './components/ImageInputForm';
import LoadingSpinner from './components/LoadingSpinner';
import Button from './components/Button';
import Header from './components/Header';
import StepIndicator from './components/StepIndicator';
import ModelSelector from './components/ModelSelector'; 
import AudioInputControl from './components/AudioInputControl';
import { ChevronDownIcon, ChevronUpIcon, ClipboardDocumentIcon, DocumentArrowDownIcon, SparklesIcon, ArrowPathIcon, PlayIcon, CogIcon, DocumentTextIcon, LightBulbIcon, MagnifyingGlassIcon, EyeIcon, CheckIcon, InformationCircleIcon, GlobeAltIcon, PaletteIcon, ArchiveBoxIcon, MicrophoneIcon, TrashIcon, CheckCircleIcon as PageTitleCheckIcon, WandMagicSparklesIcon } from './components/Icons'; // Added WandMagicSparklesIcon
import { generateFullRevealHtmlPage, validThemes } from './utils/htmlGenerator'; 


const App: React.FC = () => {
  const [uploadedFilesData, setUploadedFilesData] = useState<Array<{ name: string; content: string }>>([]);
  const [pastedText, setPastedText] = useState<string>('');
  const [topicQuery, setTopicQuery] = useState<string>('');
  const [webPageUrl, setWebPageUrl] = useState<string>(''); 
  
  const [includeFileData, setIncludeFileData] = useState<boolean>(false);
  const [includePastedText, setIncludePastedText] = useState<boolean>(false);
  const [includeTopicQuery, setIncludeTopicQuery] = useState<boolean>(false);
  const [includeWebPageUrl, setIncludeWebPageUrl] = useState<boolean>(false); 
  const [useSearchForTopic, setUseSearchForTopic] = useState<boolean>(true); 
  
  const [minSlides, setMinSlides] = useState<number>(5);
  const [letAiDecideSlides, setLetAiDecideSlides] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<AppStep>(AppStep.SETUP);
  
  const [initialAIResponse, setInitialAIResponse] = useState<InitialAIResponse | null>(null);
  const [enhancedAIResponse, setEnhancedAIResponse] = useState<EnhancedAIResponse | null>(null);
  const [pptxTextContent, setPptxTextContent] = useState<string | null>(null);
  
  const [userImageInputs, setUserImageInputs] = useState<UserProvidedImage[]>([]);
  const [userEnhancementRequests, setUserEnhancementRequests] = useState<string>('');
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [errorExplanation, setErrorExplanation] = useState<string | null>(null);
  const [isExplainingError, setIsExplainingError] = useState<boolean>(false);
  
  const [showPreview, setShowPreview] = useState<boolean>(false); 
  const [showAiSuggestions, setShowAiSuggestions] = useState<boolean>(true);
  const [showSearchResults, setShowSearchResults] = useState<boolean>(true);
  const [showPptxText, setShowPptxText] = useState<boolean>(true);

  const [displayTheme, setDisplayTheme] = useState<string>(validThemes[0]);

  const defaultModel: AvailableModel = 'gemini-2.5-flash-preview-04-17'; 
  const [selectedModel, setSelectedModel] = useState<AvailableModel>(defaultModel);
  const availableModels: AvailableModel[] = [ 
    'gemini-2.5-pro-preview-05-06', // Kept existing models as they fit pattern
    'gemini-2.5-flash-preview-05-20',
    'gemini-2.5-flash-preview-04-17',
  ];

  const [useFullHistoryForRefinement, setUseFullHistoryForRefinement] = useState<boolean>(false);
  const [allHtmlVersions, setAllHtmlVersions] = useState<string[]>([]);

  // New state for interactive slide feature
  const [interactiveSpecContent, setInteractiveSpecContent] = useState<string | null>(null);
  const [showInteractiveSpec, setShowInteractiveSpec] = useState<boolean>(true);


  const geminiService = useMemo(() => {
    try {
      return new GeminiService();
    } catch (e) {
      console.error("Failed to instantiate GeminiService:", e);
      const errorMessage = `Critical: Failed to initialize AI Service. ${e instanceof Error ? e.message : String(e)}. Please ensure API_KEY is correctly set.`;
      setError(prevError => prevError ? `${prevError}\n${errorMessage}` : errorMessage);
      return null; 
    }
  }, []); 
  
  const getActiveSearchResults = (): SearchResultItem[] | undefined => {
    if (currentStep === AppStep.ENHANCED_HTML_READY || currentStep === AppStep.PPT_TEXT_READY) {
      if (enhancedAIResponse?.search_results && enhancedAIResponse.search_results.length > 0) return enhancedAIResponse.search_results;
    }
    if (initialAIResponse?.search_results && initialAIResponse.search_results.length > 0) return initialAIResponse.search_results;
    return undefined;
  }

  const handleAddFiles = (newFiles: Array<{ name: string; content: string }>) => {
    setUploadedFilesData(prevFiles => {
      const updatedFiles = [...prevFiles];
      newFiles.forEach(newFile => {
        const existingFileIndex = updatedFiles.findIndex(f => f.name === newFile.name);
        if (existingFileIndex !== -1) {
          updatedFiles[existingFileIndex] = newFile; 
        } else {
          updatedFiles.push(newFile); 
        }
      });
      return updatedFiles;
    });
    if (newFiles.length > 0 && !includeFileData) {
        setIncludeFileData(true);
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setUploadedFilesData(prevFiles => {
        const remainingFiles = prevFiles.filter((_, index) => index !== indexToRemove);
        if (remainingFiles.length === 0) {
            setIncludeFileData(false);
        }
        return remainingFiles;
    });
  };

  const handleClearAllFiles = () => {
    setUploadedFilesData([]);
    setIncludeFileData(false);
    const fileInput = document.getElementById('file-upload-input') as HTMLInputElement;
    if (fileInput) fileInput.value = ''; 
  };

  const insertInteractiveSlide = (originalHtml: string, interactiveSlideSection: string): string => {
      if (!originalHtml || !interactiveSlideSection) return originalHtml;

      const slidesDivStartRegex = /(<div\s+class=(['"])slides\2[^>]*>)/i;
      const slidesDivMatch = originalHtml.match(slidesDivStartRegex);

      if (slidesDivMatch && slidesDivMatch[0]) {
          const slidesDivStartTag = slidesDivMatch[0];
          const slidesDivStartIndex = originalHtml.indexOf(slidesDivStartTag);
          const contentAfterSlidesDivStartTag = originalHtml.substring(slidesDivStartIndex + slidesDivStartTag.length);
          
          const firstSectionEndRegex = /<\/section>/i;
          const firstSectionEndMatch = contentAfterSlidesDivStartTag.match(firstSectionEndRegex);

          if (firstSectionEndMatch && typeof firstSectionEndMatch.index === 'number') {
              const insertionPointInSubstring = firstSectionEndMatch.index + firstSectionEndMatch[0].length;
              const absoluteInsertionPoint = slidesDivStartIndex + slidesDivStartTag.length + insertionPointInSubstring;
              return originalHtml.slice(0, absoluteInsertionPoint) + '\n' + interactiveSlideSection + '\n' + originalHtml.slice(absoluteInsertionPoint);
          } else {
              // Fallback: Insert at the beginning of the slides container's content
              console.warn("Could not find the end of the first section. Inserting interactive slide near the beginning of slides container.");
              const insertionPoint = slidesDivStartIndex + slidesDivStartTag.length;
              return originalHtml.slice(0, insertionPoint) + '\n' + interactiveSlideSection + '\n' + originalHtml.slice(insertionPoint);
          }
      }
      console.warn("Could not find <div class='slides'> tag. Returning original HTML.");
      return originalHtml;
  };


  const handleGenerateInitial = async () => {
    if (!geminiService) {
      setError("AI Service is not available. Cannot generate presentation.");
      return;
    }
    setError(null); 
    setErrorExplanation(null);
    setInteractiveSpecContent(null); // Clear any previous spec

    const inputParts: string[] = [];
    let isAnyInputSelected = false;

    if (includeFileData && uploadedFilesData.length > 0) {
      uploadedFilesData.forEach(file => {
        inputParts.push(`\n\n--- START OF UPLOADED FILE CONTENT (${file.name}) ---\n${file.content}\n--- END OF UPLOADED FILE CONTENT ---`);
      });
      isAnyInputSelected = true;
    }
    if (includePastedText && pastedText.trim()) {
      inputParts.push(`\n\n--- START OF PASTED TEXT ---\n${pastedText.trim()}\n--- END OF PASTED TEXT ---`);
      isAnyInputSelected = true;
    }
    if (includeWebPageUrl && webPageUrl.trim()) { 
      inputParts.push(`\n\n--- START OF USER-PROVIDED URL FOR CONTEXT ---\n${webPageUrl.trim()}\n--- END OF USER-PROVIDED URL FOR CONTEXT ---`);
      isAnyInputSelected = true;
    }
    if (includeTopicQuery && topicQuery.trim()) {
      inputParts.push(`\n\n--- TOPIC FOR PRESENTATION (Search ${useSearchForTopic ? 'ENABLED' : 'DISABLED - use internal knowledge'}) ---\n${topicQuery.trim()}\n--- END OF TOPIC ---`);
      isAnyInputSelected = true;
    }

    if (!letAiDecideSlides && (isNaN(minSlides) || minSlides <= 0)) {
       setError("Please specify a valid positive number for minimum slides, or let the AI decide.");
       return;
    }
    if (!isAnyInputSelected) {
      setError("Please select at least one input source (file, text, URL, or topic) and provide content for it.");
      return;
    }

    let dataToProcess: string;
    let finalGenerationMode: 'data' | 'topic';
    let finalUseSearchForAIServiceCall: boolean = false;

    const onlyTopicSelected = includeTopicQuery && topicQuery.trim() && 
                              ! (includeFileData && uploadedFilesData.length > 0) && 
                              ! (includePastedText && pastedText.trim()) &&
                              ! (includeWebPageUrl && webPageUrl.trim()); 

    if (onlyTopicSelected) {
      dataToProcess = topicQuery.trim();
      finalGenerationMode = 'topic';
      finalUseSearchForAIServiceCall = useSearchForTopic; 
    } else {
      dataToProcess = inputParts.join("").trim(); 
      finalGenerationMode = 'data'; 
    }
    
    setIsLoading(true);
    setInitialAIResponse(null); 
    setEnhancedAIResponse(null); 
    setPptxTextContent(null);
    setAllHtmlVersions([]); 
    setCurrentStep(AppStep.GENERATING_INITIAL);

    const slidesParam = letAiDecideSlides ? "optimum" : minSlides;

    try {
      const response = await geminiService.generateInitialPresentation(
          dataToProcess, 
          slidesParam, 
          finalGenerationMode, 
          selectedModel,
          finalUseSearchForAIServiceCall 
      );
      setInitialAIResponse(response);
      setAllHtmlVersions([response.html_content]);
      
      if (validThemes.includes(response.chosen_theme)) {
        setDisplayTheme(response.chosen_theme);
      } else {
        console.warn(`AI chose theme "${response.chosen_theme}" which is not in the recognized list. Defaulting to "${validThemes[0]}".`);
        setDisplayTheme(validThemes[0]);
      }
      
      setUserImageInputs(response.image_suggestions.map(s => ({ 
        type: 'ai_suggested', 
        suggestion_reference: s.slide_reference, 
        url: '', 
        description: s.description, 
        original_ai_description: s.description 
      })));
      setCurrentStep(AppStep.INITIAL_HTML_READY);
    } catch (e: any) {
      console.error("Error in handleGenerateInitial:", e);
      setError(`Error generating initial presentation: ${e.message || 'Unknown error'}`);
      setCurrentStep(AppStep.SETUP);
    }
    setIsLoading(false);
  };

  const handleProceedToEnhancementInput = () => {
    setCurrentStep(AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT);
  };

  const handleInitiateInteractiveSpecGeneration = async () => {
    if (!geminiService || !initialAIResponse || !initialAIResponse.html_content) {
      setError("AI Service or initial presentation content is not available.");
      return;
    }
    setError(null);
    setErrorExplanation(null);
    setIsLoading(true);
    setCurrentStep(AppStep.GENERATING_INTERACTIVE_SPEC);
    try {
      const specResponse = await geminiService.generateInteractiveSpec(initialAIResponse.html_content, selectedModel);
      if (specResponse && specResponse.spec_file_content) {
        setInteractiveSpecContent(specResponse.spec_file_content);
        setCurrentStep(AppStep.AWAITING_INTERACTIVE_SLIDE_DECISION);
      } else {
        throw new Error("AI did not return a valid specification for the interactive slide.");
      }
    } catch (e: any) {
      console.error("Error generating interactive spec:", e);
      setError(`Error generating interactive slide idea: ${e.message || 'Unknown error'}`);
      setCurrentStep(AppStep.INITIAL_HTML_READY); // Go back to initial ready if spec fails
    }
    setIsLoading(false);
  };

  const handleGenerateAndIncludeInteractiveSlide = async () => {
    if (!geminiService || !interactiveSpecContent || !initialAIResponse) {
      setError("AI Service, interactive spec, or initial response is missing.");
      return;
    }
    setError(null);
    setErrorExplanation(null);
    setIsLoading(true);
    setCurrentStep(AppStep.GENERATING_INTERACTIVE_SLIDE_CONTENT);
    try {
      const slideResponse = await geminiService.generateInteractiveSlideFromSpec(interactiveSpecContent, selectedModel);
      if (slideResponse && slideResponse.interactive_slide_html) {
        const modifiedHtml = insertInteractiveSlide(initialAIResponse.html_content, slideResponse.interactive_slide_html);
        
        // Update initialAIResponse with the new HTML
        const updatedInitialResponse = { ...initialAIResponse, html_content: modifiedHtml };
        setInitialAIResponse(updatedInitialResponse);
        
        // Update allHtmlVersions
        // Assuming allHtmlVersions[0] is always the latest version of the "initial" presentation before further enhancements
        setAllHtmlVersions(prev => [modifiedHtml, ...prev.slice(1)]);

        setInteractiveSpecContent(null); // Clear spec
        handleProceedToEnhancementInput(); // Proceed to next main step
      } else {
        throw new Error("AI did not return valid HTML for the interactive slide.");
      }
    } catch (e: any) {
      console.error("Error generating or including interactive slide:", e);
      setError(`Error creating interactive slide: ${e.message || 'Unknown error'}`);
      setCurrentStep(AppStep.AWAITING_INTERACTIVE_SLIDE_DECISION); // Allow retry or skip
    }
    setIsLoading(false);
  };

  const handleSkipInteractiveSlideAndProceed = () => {
    setInteractiveSpecContent(null); // Clear spec
    handleProceedToEnhancementInput(); // Proceed to next main step
  };


  const handleRefineFurther = () => {
    const hasBasePresentation = allHtmlVersions.length > 0;
    if (!hasBasePresentation) {
      setError("Cannot refine further without a presentation to start from.");
      setCurrentStep(AppStep.SETUP); 
      return;
    }
    setUserEnhancementRequests(''); 
    setPptxTextContent(null); 
    setInteractiveSpecContent(null); // Clear if user refines from a later stage
    setCurrentStep(AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT);
  };

  const handleGenerateEnhanced = async () => {
    if (!geminiService) {
      setError("AI Service is not available. Cannot enhance presentation.");
      return;
    }
    setError(null);
    setErrorExplanation(null);

    let baseHtmlInputForAIService: string;
    const currentLatestHtml = allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1] : null;

    if (!currentLatestHtml) {
        setError("Error: No base HTML found in history to enhance. Please generate an initial presentation first.");
        setCurrentStep(AppStep.SETUP);
        return;
    }

    if (useFullHistoryForRefinement && allHtmlVersions.length > 0) {
        baseHtmlInputForAIService = allHtmlVersions.map((html, index) =>
            `<!-- START HTML VERSION ${index + 1} (Initial is 1, subsequent are enhancements) -->\n${html}\n<!-- END HTML VERSION ${index + 1} -->`
        ).join("\n\n<!-- ========== SEPARATOR BETWEEN HTML VERSIONS ========== -->\n\n");
    } else {
        baseHtmlInputForAIService = currentLatestHtml;
    }

    setIsLoading(true);
    setCurrentStep(AppStep.GENERATING_ENHANCED);
    try {
      const response = await geminiService.enhancePresentation(
        baseHtmlInputForAIService,
        userImageInputs, 
        userEnhancementRequests,
        selectedModel
      );
      
      let finalEnhancedHtml = response.enhanced_html_content;
      userImageInputs.forEach((img, index) => {
        if (img.url.startsWith('data:image')) { 
            const placeholder = `ai_image_ref:${index}`;
            const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const srcAttrRegex = new RegExp(`src=(['"])${escapedPlaceholder}\\1`, 'g');
            finalEnhancedHtml = finalEnhancedHtml.replace(srcAttrRegex, `src=$1${img.url}$1`);
            const dataBgAttrRegex = new RegExp(`data-background-image=(['"])${escapedPlaceholder}\\1`, 'g');
            finalEnhancedHtml = finalEnhancedHtml.replace(dataBgAttrRegex, `data-background-image=$1${img.url}$1`);
            const styleUrlRegex = new RegExp(`url\\((['"]?)${escapedPlaceholder}\\1\\)`, 'g');
            finalEnhancedHtml = finalEnhancedHtml.replace(styleUrlRegex, `url($1${img.url}$1)`);
        }
      });

      setEnhancedAIResponse({ 
        ...response,
        enhanced_html_content: finalEnhancedHtml
      });
      setAllHtmlVersions(prevVersions => [...prevVersions, finalEnhancedHtml]); 
      setPptxTextContent(null); 
      setCurrentStep(AppStep.ENHANCED_HTML_READY);
    } catch (e: any) {
      console.error("Error in handleGenerateEnhanced:", e);
      setError(`Error enhancing presentation: ${e.message || 'Unknown error'}`);
      setCurrentStep(AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT); 
    }
    setIsLoading(false);
  };
  
  const handleGeneratePptxTextContent = async () => {
    if (!geminiService) {
      setError("AI Service is not available. Cannot generate PPT text.");
      return;
    }
    setError(null);
    setErrorExplanation(null);
    const finalCoreHtml = allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1] : null;
    if (!finalCoreHtml) {
      setError("Final presentation core HTML is missing to generate plain text for PPT.");
      setCurrentStep(allHtmlVersions.length > 1 ? AppStep.ENHANCED_HTML_READY : (allHtmlVersions.length === 1 ? AppStep.INITIAL_HTML_READY : AppStep.SETUP));
      return;
    }
    setIsLoading(true);
    setCurrentStep(AppStep.GENERATING_PPT_TEXT);
    try {
      const textContent = await geminiService.generatePptxTextContent(finalCoreHtml, selectedModel);
      setPptxTextContent(textContent);
      setCurrentStep(AppStep.PPT_TEXT_READY);
    } catch (e: any) {
      console.error("Error in handleGeneratePptxTextContent:", e);
      setError(`Error generating plain text for PPT: ${e.message || 'Unknown error'}`);
      setCurrentStep(allHtmlVersions.length > 1 ? AppStep.ENHANCED_HTML_READY : AppStep.INITIAL_HTML_READY); 
    }
    setIsLoading(false);
  };

  const downloadPresentationWithCurrentSettings = (coreHtml: string | null, filename: string) => {
    if (!coreHtml || !displayTheme ) { 
       setError(`Cannot download: HTML content or theme ('${displayTheme}') is missing.`);
       alert(`Cannot download: HTML content or theme is missing. Please ensure a presentation is fully generated and a theme is selected.`);
       return;
    }
    downloadPresentationHtml(coreHtml, displayTheme, filename);
  };


  const downloadPresentationHtml = (coreHtmlContent: string, theme: string, filename: string) => { 
    const fullHtml = generateFullRevealHtmlPage(coreHtmlContent, theme); 
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadTextFile = (text: string | null, filename: string) => {
    if (!text) {
      setError(`No text content to download for ${filename}.`);
      alert(`No text content to download for ${filename}.`);
      return;
    }
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };


  const copyToClipboard = (text: string | null) => {
    if (!text) return;
    navigator.clipboard.writeText(text)
      .then(() => alert("Content copied to clipboard!"))
      .catch(err => {
        console.error("Failed to copy content: ", err);
        setError("Failed to copy content to clipboard.");
      });
  };

  const restartProcess = () => {
    setUploadedFilesData([]);
    setPastedText('');
    setTopicQuery('');
    setWebPageUrl(''); 
    setIncludeFileData(false);
    setIncludePastedText(false);
    setIncludeTopicQuery(false);
    setIncludeWebPageUrl(false); 
    setUseSearchForTopic(true);
    setMinSlides(5);
    setLetAiDecideSlides(false); 
    setCurrentStep(AppStep.SETUP);
    setInitialAIResponse(null);
    setEnhancedAIResponse(null);
    setPptxTextContent(null);
    setError(null); 
    setErrorExplanation(null);
    setIsExplainingError(false);
    if (!geminiService) {
        setError("Critical: Failed to initialize AI Service. Please ensure API_KEY is correctly set and refresh.");
    }
    setUserImageInputs([]);
    setUserEnhancementRequests('');
    setShowPreview(false); 
    setShowAiSuggestions(true);
    setShowSearchResults(true);
    setShowPptxText(true);
    
    setDisplayTheme(validThemes[0]); 

    setSelectedModel(defaultModel);
    setUseFullHistoryForRefinement(false); 
    setAllHtmlVersions([]); 
    setInteractiveSpecContent(null); // Clear interactive spec
    const fileInput = document.getElementById('file-upload-input') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const navigateToStep = useCallback((targetStep: AppStep) => {
    if (isLoading || isExplainingError) return; 

    setError(null);
    setErrorExplanation(null);
    setIsLoading(false); 
    setInteractiveSpecContent(null); // Clear spec if navigating, user can re-trigger if needed

    const stepOrder = [AppStep.SETUP, AppStep.INITIAL_HTML_READY, AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT, AppStep.ENHANCED_HTML_READY, AppStep.PPT_TEXT_READY];
    const targetStepIndex = stepOrder.indexOf(targetStep);

    if (targetStepIndex < stepOrder.indexOf(AppStep.PPT_TEXT_READY)) {
        setPptxTextContent(null);
    }
    if (targetStepIndex < stepOrder.indexOf(AppStep.ENHANCED_HTML_READY)) {
        setEnhancedAIResponse(null);
        if (initialAIResponse) { 
             setAllHtmlVersions([initialAIResponse.html_content]); // Reset history to just initial (or modified initial)
        } else {
             setAllHtmlVersions([]);
        }
    }
    if (targetStepIndex < stepOrder.indexOf(AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT)) {
        if (initialAIResponse && targetStep === AppStep.INITIAL_HTML_READY) {
            setUserImageInputs(initialAIResponse.image_suggestions.map(s => ({ 
                type: 'ai_suggested', 
                suggestion_reference: s.slide_reference, 
                url: '', 
                description: s.description, 
                original_ai_description: s.description 
            })));
        } else {
             setUserImageInputs([]);
        }
        setUserEnhancementRequests('');
    }
    if (targetStepIndex < stepOrder.indexOf(AppStep.INITIAL_HTML_READY)) {
        setInitialAIResponse(null);
        setAllHtmlVersions([]); 
    }
    
    if (targetStep === AppStep.SETUP) {
        setShowPreview(false);
    } else if (targetStep === AppStep.INITIAL_HTML_READY || targetStep === AppStep.ENHANCED_HTML_READY || targetStep === AppStep.PPT_TEXT_READY) {
        setShowPreview(true); 
    } else if (targetStep === AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT) {
        setShowPreview(false); 
    }
    
    setCurrentStep(targetStep);

  }, [isLoading, isExplainingError, initialAIResponse]); 

  const handleExplainError = async () => {
    if (!geminiService || !error) return;

    setIsExplainingError(true);
    setErrorExplanation(null); 

    const contextSummary = {
        currentAppStep: currentStep,
        selectedAIModel: selectedModel,
        uploadedFileNames: uploadedFilesData.map(f => f.name).join(', ') || 'None',
        pastedTextLength: pastedText.length,
        topicQueryProvided: !!topicQuery.trim(),
        webPageUrlProvided: !!webPageUrl.trim(),
        initialResponseExists: !!initialAIResponse,
        enhancedResponseExists: !!enhancedAIResponse,
        htmlVersionsCount: allHtmlVersions.length,
        lastHtmlContentSnippet: allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1].substring(0, 200) + '...' : 'None',
        userEnhancementRequestLength: userEnhancementRequests.length,
        numberOfUserImages: userImageInputs.length,
        interactiveSpecContentExists: !!interactiveSpecContent,
    };

    try {
        const explanation = await geminiService.explainErrorSimply(contextSummary, error, 'gemini-2.5-flash-preview-04-17');
        setErrorExplanation(explanation);
    } catch (e: any) {
        console.error("Error getting AI explanation:", e);
        setErrorExplanation("Sorry, I couldn't get an explanation from the AI. Please try again later.");
    } finally {
        setIsExplainingError(false);
    }
  };


  const renderThemeSelector = () => (
    <CollapsibleSection title="Customize Appearance" Icon={PaletteIcon} defaultOpen={true}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> 
        <div>
          <label htmlFor="theme-select" className="block text-sm font-medium text-slate-300 mb-1">
            Theme:
          </label>
          <select
            id="theme-select"
            value={displayTheme}
            onChange={(e) => setDisplayTheme(e.target.value)}
            className="form-select w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm"
            aria-label="Select Presentation Theme"
          >
            {validThemes.map(theme => <option key={theme} value={theme}>{theme.charAt(0).toUpperCase() + theme.slice(1)}</option>)}
          </select>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Selected theme for preview/download: <span className="font-semibold text-slate-200">{displayTheme}</span>.
      </p>
    </CollapsibleSection>
  );

  const renderModelSelectorForStep = (stepId: string) => (
    <ModelSelector
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        availableModels={availableModels}
        id={`model-select-${stepId}`}
        className="bg-[#182634] rounded-xl border border-[#223649] p-6 mb-8" 
        labelClassName="text-lg font-semibold text-slate-200 mb-3"
        selectClassName="form-select w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm"
        descriptionClassName="mt-2 text-sm text-slate-400"
    />
  );

  const PageTitle: React.FC<{ title: string; subtitle?: string; icon?: React.ElementType }> = ({ title, subtitle, icon: Icon }) => (
    <div className="flex flex-col items-center text-center gap-3 py-4 mb-6">
        {Icon && <Icon className="text-5xl text-green-500" />}
        <h1 className="tracking-tight text-3xl font-bold leading-tight">{title}</h1>
        {subtitle && <p className="text-base text-slate-400">{subtitle}</p>}
    </div>
  );


  const renderContent = () => {
    if (isLoading) {
      return <LoadingSpinner message={getLoadingMessage()} />;
    }

    const isGenerateButtonDisabled = ( !letAiDecideSlides && (isNaN(minSlides) || minSlides <= 0) ) || 
                                     !( (includeFileData && uploadedFilesData.length > 0) || 
                                        (includePastedText && pastedText.trim()) || 
                                        (includeWebPageUrl && webPageUrl.trim()) || 
                                        (includeTopicQuery && topicQuery.trim()) ) ||
                                     !geminiService; 

    switch (currentStep) {
      case AppStep.SETUP:
        return (
          <div className="space-y-8 w-full">
            <PageTitle title="Create Your Presentation" subtitle="Provide your content and set initial parameters." />
            
            {renderModelSelectorForStep("setup")}
            
            <CollapsibleSection title="Slide Configuration" Icon={CogIcon} defaultOpen={true}>
              <NumberInput label="Minimum Number of Slides:" value={minSlides} onChange={setMinSlides} disabled={letAiDecideSlides} />
              <div className="mt-3 flex items-center">
                <input
                  id="let-ai-decide-slides"
                  type="checkbox"
                  checked={letAiDecideSlides}
                  onChange={e => setLetAiDecideSlides(e.target.checked)}
                  className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] focus:ring-offset-[#101a23]"
                  aria-describedby="ai-decide-slides-description"
                />
                <label htmlFor="let-ai-decide-slides" className="ml-2 text-sm font-medium text-slate-300">
                  Let AI decide the optimal number of slides
                </label>
              </div>
              <p id="ai-decide-slides-description" className="mt-1 text-xs text-slate-400 pl-6">
                  If checked, the AI will determine the slide count. Otherwise, it will aim for at least the minimum specified.
              </p>
            </CollapsibleSection>


            <CollapsibleSection title="Input Sources" Icon={DocumentTextIcon} defaultOpen={true}>
              <p className="text-sm text-slate-400 mb-4">Provide content using one or more methods below. Check the box next to each input you want to include.</p>

              <div className="p-4 bg-[#101a23]/50 rounded-lg border border-[#314d68]/50 mb-4">
                <FileUpload 
                    onFilesAdded={handleAddFiles} 
                    hasExistingFiles={uploadedFilesData.length > 0}
                    onClearAllFiles={handleClearAllFiles}
                />
                {uploadedFilesData.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-slate-300 mb-2">Selected Files ({uploadedFilesData.length}):</h4>
                    <ul className="space-y-1 max-h-48 overflow-y-auto pr-2">
                      {uploadedFilesData.map((file, index) => (
                        <li key={file.name + '-' + index} className="flex justify-between items-center text-sm text-slate-200 bg-[#101a23]/70 p-2 rounded hover:bg-[#314d68]/50">
                          <span className="truncate" title={file.name}>{file.name}</span>
                          <button 
                            onClick={() => handleRemoveFile(index)} 
                            className="text-red-400 hover:text-red-300 p-1 ml-2 rounded-full hover:bg-red-500/20"
                            aria-label={`Remove ${file.name}`}
                            title={`Remove ${file.name}`}
                            >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-3 flex items-center">
                  <input id="include-file-data" type="checkbox" checked={includeFileData} onChange={e => setIncludeFileData(e.target.checked)} disabled={uploadedFilesData.length === 0} className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] disabled:opacity-50" />
                  <label htmlFor="include-file-data" className={`ml-2 text-sm font-medium ${uploadedFilesData.length === 0 ? 'text-slate-500' : 'text-slate-300'}`}>Include uploaded file content</label>
                </div>
              </div>

              <div className="p-4 bg-[#101a23]/50 rounded-lg border border-[#314d68]/50 mb-4">
                <label htmlFor="pasted-text" className="block text-sm font-medium text-slate-300 mb-1">Paste your content here:</label>
                <div className="flex items-start space-x-2">
                  <textarea id="pasted-text" rows={6} className="form-textarea mt-1 block w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 px-3 py-2 placeholder:text-[#90adcb] text-sm" value={pastedText} onChange={(e) => { setPastedText(e.target.value); if(e.target.value.trim()) setIncludePastedText(true); else setIncludePastedText(false);}} placeholder="Paste your presentation data, script, or notes... or use the mic to dictate." aria-label="Paste your content here" />
                  <AudioInputControl 
                    geminiService={geminiService} 
                    onTranscriptionComplete={(text) => setPastedText(prev => prev + (prev ? ' ' : '') + text)}
                    inputTargetDescription="pasted text"
                    className="mt-1"
                  />
                </div>
                <div className="mt-3 flex items-center">
                  <input id="include-pasted-text" type="checkbox" checked={includePastedText} onChange={e => setIncludePastedText(e.target.checked)} disabled={!pastedText.trim()} className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] disabled:opacity-50" />
                  <label htmlFor="include-pasted-text" className={`ml-2 text-sm font-medium ${!pastedText.trim() ? 'text-slate-500' : 'text-slate-300'}`}>Include pasted text</label>
                </div>
              </div>

              <div className="p-4 bg-[#101a23]/50 rounded-lg border border-[#314d68]/50 mb-4">
                <label htmlFor="web-page-url" className="block text-sm font-medium text-slate-300 mb-1">Enter Web Page URL for context:</label>
                 <div className="flex items-center space-x-2">
                    <input id="web-page-url" type="url" className="form-input mt-1 block w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm" value={webPageUrl} onChange={(e) => { setWebPageUrl(e.target.value); if(e.target.value.trim()) setIncludeWebPageUrl(true); else setIncludeWebPageUrl(false);}} placeholder="e.g., https://example.com/article" aria-label="Enter Web Page URL" />
                    <AudioInputControl 
                        geminiService={geminiService} 
                        onTranscriptionComplete={(text) => setWebPageUrl(prev => prev + text)} 
                        inputTargetDescription="web page URL"
                        className="mt-1"
                    />
                </div>
                <div className="mt-3 flex items-center">
                  <input id="include-web-page-url" type="checkbox" checked={includeWebPageUrl} onChange={e => setIncludeWebPageUrl(e.target.checked)} disabled={!webPageUrl.trim()} className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] disabled:opacity-50" />
                  <label htmlFor="include-web-page-url" className={`ml-2 text-sm font-medium ${!webPageUrl.trim() ? 'text-slate-500' : 'text-slate-300'}`}>Include web page URL</label>
                </div>
                 <p className="mt-1 text-xs text-slate-400">Note: The AI will receive this URL as text context. It will not actively fetch or parse the page in real-time unless it is instructed to and has such capability via tools (like search).</p>
              </div>

              <div className="p-4 bg-[#101a23]/50 rounded-lg border border-[#314d68]/50">
                <label htmlFor="topic-query" className="block text-sm font-medium text-slate-300 mb-1">Enter a topic for your presentation:</label>
                <div className="flex items-center space-x-2">
                    <input id="topic-query" type="text" className="form-input mt-1 block w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm" value={topicQuery} onChange={(e) => { setTopicQuery(e.target.value); if(e.target.value.trim()) setIncludeTopicQuery(true); else setIncludeTopicQuery(false);}} placeholder="e.g., 'The Future of Renewable Energy'" aria-label="Enter a topic for your presentation" />
                    <AudioInputControl 
                        geminiService={geminiService} 
                        onTranscriptionComplete={(text) => setTopicQuery(prev => prev + (prev ? ' ' : '') + text)}
                        inputTargetDescription="presentation topic"
                        className="mt-1"
                    />
                </div>
                <div className="mt-3 flex items-center">
                  <input id="include-topic-query" type="checkbox" checked={includeTopicQuery} onChange={e => setIncludeTopicQuery(e.target.checked)} disabled={!topicQuery.trim()} className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] disabled:opacity-50" />
                  <label htmlFor="include-topic-query" className={`ml-2 text-sm font-medium ${!topicQuery.trim() ? 'text-slate-500' : 'text-slate-300'}`}>Include topic</label>
                </div>
                {includeTopicQuery && topicQuery.trim() && (
                  <div className="mt-3 pl-6">
                    <div className="flex items-center">
                      <input id="use-search-toggle" type="checkbox" checked={useSearchForTopic} onChange={e => setUseSearchForTopic(e.target.checked)} className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2]" aria-describedby="search-toggle-description"/>
                      <label htmlFor="use-search-toggle" className="ml-2 text-sm font-medium text-slate-300">Use Google Search for this topic</label>
                    </div>
                    <p id="search-toggle-description" className="mt-1 text-xs text-slate-400">If checked, AI uses Google Search. Unchecked, AI uses internal knowledge.</p>
                  </div>
                )}
              </div>
            </CollapsibleSection>
            
            <Button onClick={handleGenerateInitial} disabled={isGenerateButtonDisabled} Icon={PlayIcon} size="lg" className="w-full">Generate Initial Presentation</Button>
            {isGenerateButtonDisabled && !geminiService && <p className="text-xs text-red-400 text-center mt-2">AI Service initialization failed. Check console and API Key.</p>}
            {isGenerateButtonDisabled && !letAiDecideSlides && (isNaN(minSlides) || minSlides <= 0) && <p className="text-xs text-red-400 text-center mt-2">Minimum slides must be a positive number (or let AI decide).</p>}
            {isGenerateButtonDisabled && !((includeFileData && uploadedFilesData.length > 0) || (includePastedText && pastedText.trim()) || (includeWebPageUrl && webPageUrl.trim()) || (includeTopicQuery && topicQuery.trim())) && 
             <p className="text-xs text-yellow-300 text-center mt-2 flex items-center justify-center"><InformationCircleIcon className="w-4 h-4 mr-1"/> Please select and provide content for at least one input source.</p>}
          </div>
        );
      
      case AppStep.INITIAL_HTML_READY:
        if (!initialAIResponse || !displayTheme || allHtmlVersions.length === 0) return <p className="text-red-400">Error: Initial response data, theme or HTML history missing.</p>; 
        const initialHtmlContent = allHtmlVersions[0];
        return (
          <div className="space-y-8 w-full">
            <PageTitle title="Initial Presentation Generated!" subtitle={`The AI (model: ${selectedModel}) has created an initial version. AI Suggested Theme: '${initialAIResponse.chosen_theme}'.`} icon={PageTitleCheckIcon} />
            {renderThemeSelector()}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={() => downloadPresentationWithCurrentSettings(initialHtmlContent, 'initial_presentation.html')} Icon={DocumentArrowDownIcon} className="flex-1">Download Initial HTML</Button>
              <Button onClick={() => setShowPreview(p => !p)} variant="secondary" Icon={EyeIcon} className="flex-1">{showPreview ? "Hide" : "Show"} Preview</Button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
                <Button onClick={handleProceedToEnhancementInput} Icon={SparklesIcon} size="lg" className="flex-1 bg-green-600 hover:bg-green-500 focus:ring-green-500">Next: Add Images & Enhancements</Button>
                <Button onClick={handleInitiateInteractiveSpecGeneration} Icon={WandMagicSparklesIcon} variant="secondary" size="lg" className="flex-1 hover:border-purple-500 hover:text-purple-300 focus:ring-purple-500 text-purple-400 border-purple-600" disabled={!geminiService || !initialAIResponse?.html_content}>✨ Explore Interactive Slide Idea</Button>
            </div>
            
            {showPreview && initialHtmlContent && displayTheme && ( 
              <CollapsibleSection title="Preview Initial Presentation" Icon={EyeIcon} isOpen={showPreview} setIsOpen={setShowPreview} >
                <PresentationPreview htmlContent={initialHtmlContent} chosenTheme={displayTheme} />
              </CollapsibleSection>
            )}

            {getActiveSearchResults() && getActiveSearchResults()!.length > 0 && (
              <CollapsibleSection title="Google Search Sources Used" Icon={MagnifyingGlassIcon} isOpen={showSearchResults} setIsOpen={setShowSearchResults} >
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-300">
                  {getActiveSearchResults()!.map(result => ( <li key={result.uri}><a href={result.uri} target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline">{result.title || result.uri}</a></li> ))}
                </ul>
              </CollapsibleSection>
            )}

            <CollapsibleSection title="AI Suggestions & Next Steps" Icon={LightBulbIcon} isOpen={showAiSuggestions} setIsOpen={setShowAiSuggestions} >
              <div className="bg-[#101a23]/50 p-4 rounded-md space-y-3 border border-[#314d68]/50">
                {initialAIResponse.image_suggestions.length > 0 && ( <div> <h3 className="font-semibold text-slate-200 mb-1">AI Suggested Image Placements:</h3> <ul className="list-disc list-inside text-slate-300 text-sm space-y-1"> {initialAIResponse.image_suggestions.map((s, i) => <li key={i}><strong>{s.slide_reference}:</strong> {s.description}</li>)} </ul> <p className="text-xs text-slate-400 mt-1">You'll be able to provide URLs or generate images in the next step.</p> </div> )}
                {initialAIResponse.enhancement_queries && ( <div> <h3 className="font-semibold text-slate-200 mb-1">AI Asks:</h3> <p className="text-slate-300 text-sm whitespace-pre-wrap">{initialAIResponse.enhancement_queries}</p> <p className="text-xs text-slate-400 mt-1">You can describe these preferences in the next step.</p> </div> )}
              </div>
            </CollapsibleSection>
          </div>
        );
      
      case AppStep.AWAITING_INTERACTIVE_SLIDE_DECISION:
        if (!interactiveSpecContent) return <p className="text-red-400">Error: Interactive slide specification is missing.</p>;
        return (
            <div className="space-y-8 w-full">
                <PageTitle title="AI's Interactive Slide Idea" icon={WandMagicSparklesIcon} subtitle="The AI has proposed an idea for a 'magical' interactive slide to make your presentation more engaging. Review the specification below."/>
                {renderModelSelectorForStep("interactive-spec")}
                <CollapsibleSection title="AI-Generated Interactive Slide Specification" Icon={DocumentTextIcon} isOpen={showInteractiveSpec} setIsOpen={setShowInteractiveSpec} defaultOpen={true}>
                    <textarea
                        readOnly
                        value={interactiveSpecContent}
                        className="w-full h-96 p-4 rounded-lg bg-[#101a23] border border-[#314d68] text-slate-300 resize-y focus:outline-none focus:ring-2 focus:ring-[#0c7ff2]"
                        aria-label="AI generated interactive slide specification"
                    />
                     <p className="mt-2 text-xs text-slate-400">This specification describes an interactive element. If you proceed, the AI will attempt to build this as a self-contained slide.</p>
                </CollapsibleSection>
                <div className="flex flex-col sm:flex-row gap-3">
                    <Button onClick={handleGenerateAndIncludeInteractiveSlide} Icon={CheckIcon} size="lg" className="flex-1 bg-green-600 hover:bg-green-500 focus:ring-green-500">Yes, Generate & Include It</Button>
                    <Button onClick={handleSkipInteractiveSlideAndProceed} Icon={TrashIcon} variant="secondary" size="lg" className="flex-1">No, Skip This Idea</Button>
                </div>
            </div>
        );

      case AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT:
        const latestHtmlInHistory = allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1] : null;
        if (!latestHtmlInHistory || !displayTheme) return <p className="text-red-400">Error: Base HTML or theme missing for this step.</p>; 
        if (!geminiService) {
             return (
                <div className="space-y-6 w-full">
                    <PageTitle title="AI Service Error" subtitle="The AI service could not be initialized. This is often due to a missing or invalid API key. Please check the console for detailed error messages and ensure your API key is correctly configured." />
                    <Button onClick={restartProcess} Icon={ArrowPathIcon} className="mt-4">Restart Setup</Button>
                </div>);
        }
        
        const currentAiQueries = (enhancedAIResponse?.ai_confirmation_or_further_queries && enhancedAIResponse.ai_confirmation_or_further_queries.trim() !== initialAIResponse?.enhancement_queries?.trim()) ? enhancedAIResponse.ai_confirmation_or_further_queries : initialAIResponse?.enhancement_queries;
        const previewTitleForRefinement = allHtmlVersions.length > 1 ? "Preview Current Base (Before This Refinement)" : "Preview Initial Presentation (Before Enhancements)";

        return (
          <div className="space-y-8 w-full">
            <PageTitle title="Add Images & Refinements" subtitle={`Provide image URLs, generate images with AI, or add your own. Also, describe any further enhancements. Current Theme: '${displayTheme}'.`} />
            {renderModelSelectorForStep("enhancement-input")}

            <CollapsibleSection title="Refinement Context" Icon={ArchiveBoxIcon} defaultOpen={false}>
                <div className="flex items-center">
                    <input
                        id="use-full-history-toggle"
                        type="checkbox"
                        checked={useFullHistoryForRefinement}
                        onChange={e => setUseFullHistoryForRefinement(e.target.checked)}
                        className="h-4 w-4 text-[#0c7ff2] bg-[#101a23] border-[#314d68] rounded focus:ring-[#0c7ff2] focus:ring-offset-[#101a23]"
                        aria-describedby="full-history-description"
                    />
                    <label htmlFor="use-full-history-toggle" className="ml-3 text-sm font-medium text-slate-200 flex items-center">
                       Use Full Presentation History for this Refinement
                    </label>
                </div>
                <p id="full-history-description" className="mt-2 text-xs text-slate-400 pl-7">
                    If checked, the AI receives all previously generated HTML versions for better context. Otherwise, only the last version is sent.
                </p>
            </CollapsibleSection>
            
            <ImageInputForm
              userProvidedImages={userImageInputs}
              onUserProvidedImagesChange={setUserImageInputs}
              additionalEnhancements={userEnhancementRequests}
              onAdditionalEnhancementsChange={setUserEnhancementRequests}
              aiEnhancementQueries={currentAiQueries}
              geminiService={geminiService} 
            />
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <Button onClick={handleGenerateEnhanced} Icon={CogIcon} disabled={!geminiService} className="flex-1" size="lg">Generate Enhanced Presentation</Button>
                {allHtmlVersions.length > 0 && initialAIResponse && 
                  <Button onClick={() => downloadPresentationWithCurrentSettings(allHtmlVersions[0], 'initial_presentation.html')} variant="secondary" Icon={DocumentArrowDownIcon} className="flex-1">Download Initial HTML (Current Theme)</Button>
                }
            </div>
             {latestHtmlInHistory && displayTheme && ( 
              <CollapsibleSection title={previewTitleForRefinement} Icon={EyeIcon} isOpen={showPreview} setIsOpen={setShowPreview} >
                <PresentationPreview htmlContent={latestHtmlInHistory} chosenTheme={displayTheme} />
              </CollapsibleSection>
            )}
          </div>
        );
        
      case AppStep.ENHANCED_HTML_READY:
        const finalEnhancedHtml = allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1] : null;
        if (!enhancedAIResponse || !finalEnhancedHtml || !displayTheme ) return <p className="text-red-400">Error: Data or theme missing.</p>; 

        return (
          <div className="space-y-8 w-full">
            <PageTitle title="Enhanced Presentation Complete!" icon={PageTitleCheckIcon} 
                subtitle={enhancedAIResponse.ai_confirmation_or_further_queries || "Your presentation with integrated images and refinements is ready."} />
            {renderModelSelectorForStep("enhanced-ready")}
            <p className="text-sm text-slate-400 text-center">Model used for last enhancement: {selectedModel}. Full history used: {useFullHistoryForRefinement ? 'Yes' : 'No'}</p>
            {renderThemeSelector()}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={() => downloadPresentationWithCurrentSettings(finalEnhancedHtml, 'enhanced_presentation.html')} Icon={DocumentArrowDownIcon} className="flex-1" size="lg">Download Enhanced HTML</Button>
              <Button onClick={handleRefineFurther} Icon={CogIcon} variant="secondary" className="flex-1 hover:border-[#0c7ff2] hover:text-[#0c7ff2]" disabled={!geminiService}>Refine Further</Button>
            </div>
             <Button onClick={handleGeneratePptxTextContent} Icon={DocumentTextIcon} className="w-full bg-green-600 hover:bg-green-500 focus:ring-green-500" disabled={!geminiService}>Generate Plain Text for PPT</Button>
             <Button onClick={() => setShowPreview(p => !p)} variant="secondary" Icon={EyeIcon} className="w-full">{showPreview ? "Hide" : "Show"} Preview</Button>
            
            {showPreview && finalEnhancedHtml && displayTheme && ( 
              <CollapsibleSection title="Preview Enhanced Presentation" Icon={EyeIcon} isOpen={showPreview} setIsOpen={setShowPreview} >
                <PresentationPreview htmlContent={finalEnhancedHtml} chosenTheme={displayTheme} />
              </CollapsibleSection>
            )}
             {getActiveSearchResults() && getActiveSearchResults()!.length > 0 && (
              <CollapsibleSection title="Google Search Sources Used (Last Enhancement)" Icon={MagnifyingGlassIcon} isOpen={showSearchResults} setIsOpen={setShowSearchResults} >
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-300">
                  {getActiveSearchResults()!.map(result => ( <li key={result.uri}><a href={result.uri} target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline">{result.title || result.uri}</a></li> ))}
                </ul>
              </CollapsibleSection>
            )}
          </div>
        );

      case AppStep.PPT_TEXT_READY:
         const finalHtmlForPptStep = allHtmlVersions.length > 0 ? allHtmlVersions[allHtmlVersions.length - 1] : null;
         if (!finalHtmlForPptStep || !displayTheme ) return <p className="text-red-400">Error: Data or theme missing for this step.</p>; 
        return (
          <div className="space-y-8 w-full">
            <PageTitle title="Plain Text for PowerPoint is Generated!" icon={PageTitleCheckIcon} subtitle={`The AI (model: ${selectedModel}) has generated plain text for your presentation.`} />
            {renderModelSelectorForStep("ppt-ready")}
            {renderThemeSelector()}
             <CollapsibleSection title="Plain Text Content for PPT" isOpen={showPptxText} setIsOpen={setShowPptxText} Icon={DocumentTextIcon} defaultOpen={true}>
              <div className="relative">
                <textarea 
                    readOnly 
                    value={pptxTextContent || "No plain text content generated."} 
                    className="w-full h-64 p-4 rounded-lg bg-[#101a23] border border-[#314d68] text-slate-300 resize-none focus:outline-none focus:ring-2 focus:ring-[#0c7ff2]" 
                    aria-label="Plain text content for PPT" 
                />
              </div>
              <div className="mt-4 flex flex-col sm:flex-row gap-3">
                  <Button onClick={() => copyToClipboard(pptxTextContent)} Icon={ClipboardDocumentIcon} className="flex-1">Copy Text</Button>
                  <Button onClick={() => downloadTextFile(pptxTextContent, 'presentation_content.txt')} variant="secondary" Icon={DocumentArrowDownIcon} className="flex-1">Download .txt</Button>
              </div>
            </CollapsibleSection>
            <div className="flex flex-col sm:flex-row gap-3">
                 <Button onClick={() => downloadPresentationWithCurrentSettings(finalHtmlForPptStep, 'final_presentation.html')} Icon={DocumentArrowDownIcon} className="flex-1" size="lg" disabled={!finalHtmlForPptStep}>Download Final HTML</Button>
                 { (finalHtmlForPptStep) && <Button onClick={handleRefineFurther} Icon={CogIcon} variant="secondary" className="flex-1 hover:border-[#0c7ff2] hover:text-[#0c7ff2]" disabled={!geminiService}>Refine HTML Further</Button>}
            </div>
             {showPreview && finalHtmlForPptStep && displayTheme && ( 
              <CollapsibleSection title="Preview Final Presentation (HTML Basis)" Icon={EyeIcon} isOpen={showPreview} setIsOpen={setShowPreview} defaultOpen={false} >
                <PresentationPreview htmlContent={finalHtmlForPptStep} chosenTheme={displayTheme} />
              </CollapsibleSection>
            )}
          </div>
        );
      default: // This includes GENERATING_INTERACTIVE_SPEC and GENERATING_INTERACTIVE_SLIDE_CONTENT
        return <LoadingSpinner message={getLoadingMessage()} />;
    }
  };
  
  const getLoadingMessage = () => {
    switch (currentStep) {
      case AppStep.GENERATING_INITIAL: return `Creating initial presentation core with ${selectedModel}... (includes per-slide transitions)`;
      case AppStep.GENERATING_INTERACTIVE_SPEC: return `AI is brainstorming a 'magical' interactive slide idea with ${selectedModel}...`;
      case AppStep.GENERATING_INTERACTIVE_SLIDE_CONTENT: return `AI is crafting the interactive slide with ${selectedModel}...`;
      case AppStep.GENERATING_ENHANCED: return `Applying enhancements with ${selectedModel}${useFullHistoryForRefinement ? ' (using full history)' : ''}... (This may take a moment if many images were generated or the base presentation is large)`;
      case AppStep.GENERATING_PPT_TEXT: return `Generating plain text for PPT with ${selectedModel}...`;
      default: return "Loading...";
    }
  };

  useEffect(() => {
    if (!geminiService && !error?.includes("Critical: Failed to initialize AI Service")) {
        setError(prevError => {
            const initError = "Critical: AI Service is not initialized. Please ensure API_KEY is set and refresh.";
            if (prevError?.includes(initError)) return prevError;
            return prevError ? `${prevError}\n${initError}` : initError;
        });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geminiService]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header onRestart={restartProcess} />
      <main className="px-4 sm:px-10 md:px-20 lg:px-40 flex flex-1 justify-center py-8">
        <div className="layout-content-container flex flex-col max-w-[960px] flex-1 gap-6 md:gap-8">
          <StepIndicator currentStep={currentStep} onStepClick={navigateToStep} />
          {error && (
            <div className="my-4 p-4 bg-red-700/30 text-red-200 border border-red-600 rounded-xl" role="alert">
              <div className="flex justify-between items-start">
                <div>
                    <p className="font-semibold text-lg">Error Encountered</p>
                    <p className="whitespace-pre-wrap text-sm mt-1">{error}</p>
                </div>
                <Button onClick={() => { setError(null); setErrorExplanation(null); setIsExplainingError(false);}} variant="danger" size="sm" className="ml-4 flex-shrink-0 !bg-red-500/50 hover:!bg-red-400/60 !border-red-400/70">Dismiss</Button>
              </div>
              
              {geminiService && (
                <div className="mt-3 pt-3 border-t border-red-600/50">
                    <Button 
                        onClick={handleExplainError} 
                        variant="secondary" 
                        size="sm" 
                        Icon={LightBulbIcon}
                        disabled={isExplainingError || !geminiService}
                        className="bg-yellow-600/40 hover:bg-yellow-500/50 text-yellow-100 border-yellow-500/60 focus:ring-yellow-400"
                    >
                        {isExplainingError ? 'Thinking...' : 'Explain Error Simply'}
                    </Button>
                </div>
              )}
              {isExplainingError && <LoadingSpinner message="Asking AI for a simpler explanation..." />}
              {errorExplanation && !isExplainingError && (
                <div className="mt-3 p-3 bg-[#0c7ff2]/20 border border-[#0c7ff2]/40 rounded-md">
                    <p className="font-semibold text-[#0c7ff2] mb-1">AI Explanation:</p>
                    <p className="whitespace-pre-wrap text-sm text-slate-200">{errorExplanation}</p>
                </div>
              )}
            </div>
          )}
          {renderContent()}
        </div>
      </main>
      <footer className="text-center p-6 text-sm text-slate-500 border-t border-[#223649]">
        Follow RADDOC: 
        <a href="https://x.com/raddoc96" target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline mx-1">Twitter</a> |
        <a href="https://youtube.com/@medirobot96" target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline mx-1">YouTube</a> |
        <a href="https://t.me/Medicine_Chatgpt" target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline mx-1">Telegram</a> |
        <a href="https://whatsapp.com/channel/0029Va7em0M3QxS58ILSbl2q" target="_blank" rel="noopener noreferrer" className="text-[#0c7ff2] hover:underline mx-1">WhatsApp</a>
      </footer>
    </div>
  );
};

interface CollapsibleSectionProps {
  title: string;
  children: React.ReactNode;
  isOpen?: boolean; 
  setIsOpen?: (isOpen: boolean) => void; 
  Icon?: React.ElementType;
  defaultOpen?: boolean; 
  className?: string;
  titleClassName?: string;
  contentClassName?: string;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ 
  title, 
  children, 
  isOpen: controlledIsOpen, 
  setIsOpen: setControlledIsOpen, 
  Icon, 
  defaultOpen = false,
  className = "bg-[#182634] rounded-xl border border-[#223649]",
  titleClassName = "text-lg font-semibold",
  contentClassName = "p-6 border-t border-[#223649]"
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = controlledIsOpen !== undefined ? setControlledIsOpen! : setInternalIsOpen;


  return (
    <section className={className}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full p-6 cursor-pointer hover:bg-[#223649]/50 transition-colors rounded-t-xl focus:outline-none focus:ring-2 focus:ring-[#0c7ff2] focus:ring-offset-2 focus:ring-offset-[#101a23]"
        aria-expanded={isOpen}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-').toLowerCase()}`}
      >
        <div className="flex items-center gap-3">
          {Icon && <Icon className="w-5 h-5 text-[#0c7ff2]" aria-hidden="true" />}
          <h2 className={`${titleClassName} text-slate-100`}>{title}</h2>
        </div>
        {isOpen ? <ChevronUpIcon className="w-6 h-6 text-slate-400" aria-hidden="true" /> : <ChevronDownIcon className="w-6 h-6 text-slate-400" aria-hidden="true" />}
      </button>
      {isOpen && (
        <div 
            id={`collapsible-content-${title.replace(/\s+/g, '-').toLowerCase()}`}
            className={contentClassName}
        >
          {children}
        </div>
      )}
    </section>
  );
};

export default App;
