
interface Section {
  title: string;
  content: string;
  isOutline: boolean;
}

const numberToChinese = (num: number) => {
  const chnNumChar = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const chnUnitSection = ["", "万", "亿", "万亿", "亿亿"];
  const chnUnitChar = ["", "十", "百", "千"];

  const sectionToChinese = (section: number) => {
    let strIns = '', chnStr = '';
    let unitPos = 0;
    let zero = true;
    while (section > 0) {
      let v = section % 10;
      if (v === 0) {
        if (!zero) {
          zero = true;
          chnStr = chnNumChar[v] + chnStr;
        }
      } else {
        zero = false;
        strIns = chnNumChar[v];
        strIns += chnUnitChar[unitPos];
        chnStr = strIns + chnStr;
      }
      unitPos++;
      section = Math.floor(section / 10);
    }
    return chnStr;
  };

  let unitPos = 0;
  let strIns = '', chnStr = '';
  let needZero = false;

  if (num === 0) return chnNumChar[0];

  while (num > 0) {
    let section = num % 10000;
    if (needZero) {
      chnStr = chnNumChar[0] + chnStr;
    }
    strIns = sectionToChinese(section);
    strIns += (section !== 0) ? chnUnitSection[unitPos] : chnUnitSection[0];
    chnStr = strIns + chnStr;
    needZero = (section < 1000) && (section > 0);
    num = Math.floor(num / 10000);
    unitPos++;
  }
  
  // Fix "一十" to "十" for 10-19
  if (chnStr.startsWith('一十')) {
      chnStr = chnStr.substring(1);
  }
  
  return chnStr;
};

const chineseToNumber = (chnStr: string): number => {
  const chnNumChar: {[key: string]: number} = {
    "零": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9,
    "十": 10, "百": 100, "千": 1000, "万": 10000, "亿": 100000000
  };
  
  let rtn = 0;
  let section = 0;
  let number = 0;
  let secUnit = false;
  let str = chnStr.split('');

  for(let i = 0; i < str.length; i++){
      let num = chnNumChar[str[i]];
      if(typeof num !== 'undefined'){
          let unit = num % 10;
          if(unit === 0 && num !== 0){ // Unit (10, 100, 1000...)
              if(section === 0) section = 1;
              section *= num;
              // handling "十" special case (e.g. 十五 -> 15, not 105)
              // But my logic here is simplified. 
              // Standard logic:
              if (num === 10 && section === 10 && number === 0) {
                  // Case for "十", "十二" -> starts with 10
                  // actually section=1, num=10 -> section=10.
              }
          } else if (num > 9) { // Wan, Yi
               // Large unit
               if (section !== 0) rtn += section;
               else rtn += number;
               section = 0;
               number = 0;
               if (num === 10000) {
                   rtn *= 10000;
               } else if (num === 100000000) {
                   rtn *= 100000000;
               }
          } else {
              // Digit
              number = num;
              // If next is unit, we don't add yet?
              // Simple parser:
              // value += num
          }
      }
  }
  
  // A simpler approach for standard chapter numbers (usually < 10000)
  // Or use a library? No external lib allowed easily.
  // Let's implement a robust one or just map 0-100?
  // Most chapters are 1-2000.
  
  // Re-implementation of chineseToNumber
  let result = 0;
  let temp = 0;
  let billion = 0;
  
  for (let i = 0; i < chnStr.length; i++) {
      let char = chnStr[i];
      let num = chnNumChar[char];
      
      if (num === undefined) continue;
      
      if (num === 100000000) {
          result += temp;
          result *= 100000000;
          billion += result;
          result = 0;
          temp = 0;
      } else if (num === 10000) {
          result += temp;
          result *= 10000;
          temp = 0;
      } else if (num >= 10) {
          if (temp === 0) temp = 1;
          temp *= num;
          result += temp;
          temp = 0;
      } else {
          temp = num;
      }
  }
  result += temp;
  result += billion;
  return result;
};

export const parseNovelContent = (fullContent: string): { sections: Section[], maxChapterNum: number } => {
  // 1. Split content by markdown headers (handle start of file too)
  // Use a regex that matches start of line ##
  // split will include the separators if captured, but we don't want that.
  // We can just split by \n and look for ##
  
  // Better split:
  const rawParts = fullContent.split(/(?:^|\n)##\s+/);
  
  const parsedSections: Section[] = [];
  let maxChapterNum = 0;

  // The first part is usually the main outline intro or title
  if (rawParts[0]) {
    const lines = rawParts[0].split('\n');
    const titleLine = lines[0];
    const title = titleLine.replace(/^[\#\s]+/, '').trim();
    
    // Join the rest as content
    let content = lines.slice(1).join('\n').trim();
    
    // User request: Remove # and * from story introduction (Outline)
    // We remove them globally from the content of the outline to clean up AI markdown artifacts
    content = content.replace(/[\#\*]/g, '');

    parsedSections.push({
      title: title || '作品大纲 / 设定',
      content: content || '(暂无内容)',
      isOutline: true
    });
  }

  // Pre-process parts
  const tempSections: { title: string; content: string; rawTitle: string }[] = [];
  for (let i = 1; i < rawParts.length; i++) {
    const part = rawParts[i];
    const firstLineEnd = part.indexOf('\n');
    const titleCandidate = firstLineEnd > -1 ? part.substring(0, firstLineEnd).trim() : part.trim();
    let body = firstLineEnd > -1 ? part.substring(firstLineEnd).trim() : '';
    
    tempSections.push({
        title: titleCandidate,
        content: body,
        rawTitle: titleCandidate
    });
  }

  // Merge logic
  const mergedSections: Section[] = [...parsedSections];
  let currentChapter: Section | null = null;
  let currentChapterNum = -1;

  // Helper to clean title
  const cleanChapterTitle = (rawTitle: string, chapterNum: number) => {
      let title = rawTitle
          .replace(/(?:第\s*[\d一二三四五六七八九十百千]+\s*章)|(?:Chapter\s*\d+)|(?:^\d+\.)/i, '')
          .replace(/^[:：\s]+/, '')
          .trim();

      if (title.match(/^第[一二三四五六七八九十百千]+章/)) {
           title = title.replace(/^第[一二三四五六七八九十百千]+章[:：\s]*/, '');
      }

      const chineseNum = numberToChinese(chapterNum);
      const arabicNum = chapterNum.toString();
      
      let loopGuard = 0;
      while (loopGuard < 5) {
           let changed = false;
           title = title.trim();
           
           // Remove markdown symbols like #, *, -, > from start
           if (title.match(/^[\#\*\-\>\=]+\s*/)) {
               title = title.replace(/^[\#\*\-\>\=]+\s*/, '');
               changed = true;
           }

           if (title.startsWith(`第${chineseNum}章`)) {
                title = title.replace(new RegExp(`^第${chineseNum}章[:：\\s]*`), '');
                changed = true;
           } else if (title.match(/^第[一二三四五六七八九十百千]+章/)) {
                title = title.replace(/^第[一二三四五六七八九十百千]+章[:：\s]*/, '');
                changed = true;
           } else if (title.match(new RegExp(`^第${arabicNum}章`))) {
                title = title.replace(new RegExp(`^第${arabicNum}章[:：\\s]*`), '');
                changed = true;
           } else if (title.match(new RegExp(`^Chapter\\s*${arabicNum}`, 'i'))) {
                title = title.replace(new RegExp(`^Chapter\\s*${arabicNum}[:：\\s]*`, 'i'), '');
                changed = true;
           }
           
           const trimmed = title.replace(/^[:：\s]+/, '');
           if (trimmed !== title) { title = trimmed; changed = true; }
           
           if (!changed) break;
           loopGuard++;
      }
      return title;
  };

  for (const section of tempSections) {
      // Parse chapter number
      // Enhanced regex to match "第2章", "第2章 Title", "Chapter 2", "2. Title"
      // AND "第二章" (Chinese numbers)
      const chapterMatch = section.rawTitle.match(/(?:第\s*([\d一二三四五六七八九十百千]+)\s*章)|(?:Chapter\s*(\d+))|(?:^(\d+)\.)/i);
      let thisChapterNum = -1;
      
      if (chapterMatch) {
          const numStr = chapterMatch[1] || chapterMatch[2] || chapterMatch[3];
          // Check if numStr is digits or chinese
          if (/^\d+$/.test(numStr)) {
             thisChapterNum = parseInt(numStr);
          } else {
             thisChapterNum = chineseToNumber(numStr);
          }

          if (!isNaN(thisChapterNum)) {
              if (thisChapterNum > maxChapterNum) maxChapterNum = thisChapterNum;
          }
      }

      // If it's a new chapter number (and different from current), start new chapter
      // If it's the SAME chapter number, merge it!
      const isNewChapter = thisChapterNum !== -1 && thisChapterNum !== currentChapterNum;
      const isMerge = thisChapterNum !== -1 && thisChapterNum === currentChapterNum;

      if (isNewChapter) {
          if (currentChapter) mergedSections.push(currentChapter);

          // Standardize Title
          let cleanTitle = cleanChapterTitle(section.rawTitle, thisChapterNum);

          // Initial body content
          let bodyContent = section.content;

          // DEBUG: Log cleaning process
          // console.log(`[Parser] Raw Title: "${section.rawTitle}"`);
          // console.log(`[Parser] Cleaned Title (Initial): "${cleanTitle}"`);

          // Aggressively extract subtitle from body if title is empty/generic
          // OR if body starts with a clear "第X章：Subtitle" pattern which is better than current title
          
          // First, let's clean up any placeholder like (本章暂无内容) from the start of bodyContent
          // Because if body starts with placeholder, firstLine will be placeholder, and we miss the subtitle on 2nd line
          // bodyContent is already initialized above
          if (bodyContent.startsWith('(本章暂无内容)')) {
               const nextContentIndex = bodyContent.indexOf('\n');
               if (nextContentIndex > -1) {
                   bodyContent = bodyContent.substring(nextContentIndex).trim();
               } else {
                   bodyContent = '';
               }
          }
          
          const firstLineEnd = bodyContent.indexOf('\n');
          const firstLine = firstLineEnd > -1 ? bodyContent.substring(0, firstLineEnd).trim() : bodyContent.trim();
          
          if (firstLine.length > 0 && firstLine.length < 50 && !/[。！？]$/.test(firstLine)) {
               // Check if it matches chapter pattern with subtitle "第X章：Subtitle"
               const match = firstLine.match(/^(?:第[一二三四五六七八九十百千\d]+章|Chapter\s*\d+)[:：\s]+(.+)$/);
               if (match) {
                    cleanTitle = match[1].trim();
                    // We found a better title in body, so we update cleanTitle
                    // AND we remove this line from bodyContent
                    bodyContent = firstLineEnd > -1 ? bodyContent.substring(firstLineEnd).trim() : '';
                    
                    // NEW: After extracting from body, cleanTitle might STILL have prefix if regex match was partial
                    // e.g. "第一章：第一章：雨夜" -> match[1] might be "第一章：雨夜"
                    // So we must run the cleaner loop AGAIN on this new cleanTitle
                    // console.log(`[Parser] Extracted from body: "${cleanTitle}"`);
                    
                    cleanTitle = cleanChapterTitle(cleanTitle, thisChapterNum);
                    // console.log(`[Parser] Final Clean Title: "${cleanTitle}"`);
                    
               } else if (!cleanTitle && !firstLine.match(/^第.+章/)) {
                    // Only use first line as subtitle if we don't have one and it's not just "第X章"
                    cleanTitle = firstLine;
                    bodyContent = firstLineEnd > -1 ? bodyContent.substring(firstLineEnd).trim() : '';
               }
          }

          // Final safety check before constructing newTitle
          let finalSubtitle = cleanChapterTitle(cleanTitle, thisChapterNum);

          const newTitle = `第${numberToChinese(thisChapterNum)}章${finalSubtitle ? '：' + finalSubtitle : ''}`;
          
          currentChapter = {
              title: newTitle,
              content: bodyContent,
              isOutline: false
          };
          currentChapterNum = thisChapterNum;

      } else if (isMerge && currentChapter) {
           // Merge into current chapter
           // Check if this new part has a better title (subtitle)
           let cleanTitle = cleanChapterTitle(section.rawTitle, thisChapterNum);
           
           if (cleanTitle && !currentChapter.title.includes('：')) {
               // If current title is generic "第一章" and this part has "第一章：Subtitle"
               // Update the title!
               currentChapter.title = currentChapter.title + '：' + cleanTitle;
           }

           currentChapter.content += '\n\n' + section.content;

      } else {
          // Not a chapter header, or orphan content
          if (currentChapter) {
               currentChapter.content += '\n\n' + section.rawTitle + '\n' + section.content;
          } else {
               mergedSections.push({
                  title: section.rawTitle,
                  content: section.content,
                  isOutline: true
              });
          }
      }
  }

  if (currentChapter) mergedSections.push(currentChapter);

  // Final cleanup
  const finalSections = mergedSections.map(section => {
      let body = section.content;
      
      // Remove "(本章暂无内容)"
      if (body.includes('(本章暂无内容)')) {
          body = body.replace(/\(本章暂无内容\)/g, '').trim();
      }

      // Loop to remove leading newlines and redundant titles until clean
      let clean = false;
      while (!clean) {
          clean = true;
          body = body.trim();
          
          const lines = body.split('\n');
          if (lines.length > 0) {
              const firstLine = lines[0].trim();
              
              // Extract the "Chapter X" part from section title for comparison
              // section.title is like "第一章：Subtitle"
              const sectionTitlePrefixMatch = section.title.match(/^第[一二三四五六七八九十百千]+章/);
              const sectionTitlePrefix = sectionTitlePrefixMatch ? sectionTitlePrefixMatch[0] : '';
              const subtitle = section.title.includes('：') ? section.title.split('：')[1] : '';

              const isRedundant = firstLine && (
                  section.title === firstLine || 
                  (sectionTitlePrefix && firstLine === sectionTitlePrefix) || 
                  (subtitle && firstLine === subtitle) ||
                  firstLine.match(/^第.+章[:：].+/) || // Full chapter header pattern
                  firstLine.match(/^第.+章$/)
              );

              if (isRedundant) {
                  body = lines.slice(1).join('\n');
                  clean = false;
              }
          }
      }

      return {
          ...section,
          content: body || '(本章暂无内容)'
      };
  });

  return { sections: finalSections, maxChapterNum };
};
