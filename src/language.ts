export type Language='zh'|'en'

const preference='astra.language'

// Only the primary browser language counts. A secondary Chinese translation
// preference must not override a system whose first language is different.
export function systemLanguage(locale:string):Language{
  return /^zh(?:[-_]|$)/i.test(locale)?'zh':'en'
}

export function initialLanguage():Language{
  try{
    const saved=localStorage.getItem(preference)
    if(saved==='zh'||saved==='en')return saved
  }catch{
    // Some browsers disallow storage on file: URLs or in private windows.
  }
  return systemLanguage(navigator.language||navigator.languages?.[0]||'')
}

export function rememberLanguage(language:Language){
  // Save only an explicit choice, even when it matches the detected one.
  try{localStorage.setItem(preference,language)}catch{
    // The in-memory choice still works for this visit.
  }
}
