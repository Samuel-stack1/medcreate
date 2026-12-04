/* Stable font IDs are shared by the sticker editor, Stories and saved projects. */
const creationFonts={
 serif:{label:'Editorial',family:'Playfair Display',weight:500,group:'Editoriais'},
 italic:{label:'Itálica',family:'Playfair Display',weight:500,style:'italic',group:'Editoriais'},
 sans:{label:'Moderna',family:'Poppins',weight:400,group:'Modernas'},
 bold:{label:'Forte',family:'Poppins',weight:800,group:'Modernas'},
 dmserif:{label:'DM Serif Display',family:'DM Serif Display',weight:400,group:'Editoriais'},
 cormorant:{label:'Cormorant Garamond',family:'Cormorant Garamond',weight:400,group:'Editoriais'},
 bodoni:{label:'Bodoni Moda',family:'Bodoni Moda',weight:400,group:'Editoriais'},
 baskerville:{label:'Libre Baskerville',family:'Libre Baskerville',weight:400,group:'Editoriais'},
 lora:{label:'Lora',family:'Lora',weight:400,group:'Editoriais'},
 prata:{label:'Prata',family:'Prata',weight:400,group:'Editoriais'},
 cinzel:{label:'Cinzel',family:'Cinzel',weight:400,group:'Editoriais'},
 montserrat:{label:'Montserrat',family:'Montserrat',weight:400,group:'Modernas'},
 raleway:{label:'Raleway',family:'Raleway',weight:400,group:'Modernas'},
 josefin:{label:'Josefin Sans',family:'Josefin Sans',weight:400,group:'Modernas'},
 quicksand:{label:'Quicksand',family:'Quicksand',weight:400,group:'Modernas'},
 bebas:{label:'Bebas Neue',family:'Bebas Neue',weight:400,group:'Modernas'},
 greatvibes:{label:'Great Vibes',family:'Great Vibes',weight:400,group:'Manuscritas'},
 allura:{label:'Allura',family:'Allura',weight:400,group:'Manuscritas'},
 sacramento:{label:'Sacramento',family:'Sacramento',weight:400,group:'Manuscritas'},
 caveat:{label:'Caveat',family:'Caveat',weight:400,group:'Manuscritas'}
};
function creationFont(key,size){const f=creationFonts[key]||creationFonts.serif;return `${f.style==='italic'?'italic ':''}${f.weight} ${size}px "${f.family}"`;}
function creationFontOptions(selected){return ['Editoriais','Modernas','Manuscritas'].map(group=>`<optgroup label="${group}">${Object.entries(creationFonts).filter(([,f])=>f.group===group).map(([key,f])=>`<option value="${key}" ${selected===key?'selected':''}>${f.label}${['serif','italic','sans','bold'].includes(key)?' · '+f.family:''}</option>`).join('')}</optgroup>`).join('');}
