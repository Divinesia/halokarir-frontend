// Compact 24px stroke icons. Kept local to avoid version-specific icon aliases.
const paths={
 Bold:'M6 4h8a4 4 0 0 1 0 8H6m0 0h9a4 4 0 0 1 0 8H6V4',
 Italic:'M11 4h8M5 20h8M15 4 9 20',Underline:'M6 4v8a6 6 0 0 0 12 0V4M4 20h16',Strikethrough:'M4 12h16M17 7c0-4-11-5-11 1 0 2 2 3 5 4m1 0c4 1 6 2 6 5 0 5-12 5-12 0',
 List:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',ListOrdered:'M9 6h12M9 12h12M9 18h12M3 4h1v5M2 9h3M2 13c4-3 5 1 2 3l-2 3h4',
 IndentIncrease:'M10 5h11M10 12h11M10 19h11M3 8l4 4-4 4',IndentDecrease:'M10 5h11M10 12h11M10 19h11M7 8l-4 4 4 4',Quote:'M10 6H4v7h5c0 3-1 4-4 5m15-12h-6v7h5c0 3-1 4-4 5',
 Link2:'M10 14l4-4M8 16H7a5 5 0 0 1 0-10h4m2 0h4a5 5 0 0 1 0 10h-1',Unlink:'M4 4l16 16M10 6H7a5 5 0 0 0 0 10h1m8 0h1a5 5 0 0 0 0-10h-3',
 Table:'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16',AlignLeft:'M3 5h18M3 10h12M3 15h18M3 20h12',AlignCenter:'M3 5h18M6 10h12M3 15h18M6 20h12',AlignRight:'M3 5h18M9 10h12M3 15h18M9 20h12',AlignJustify:'M3 5h18M3 10h18M3 15h18M3 20h18',
 FolderOpen:'M3 8V5h6l2 3h10v2M3 8v12h15l4-10H7l-4 10',Sigma:'M19 4H5l8 8-8 8h14',Undo2:'M8 6 3 11l5 5M3 11h11a6 6 0 0 1 6 6',Redo2:'m16 6 5 5-5 5m5-5H10a6 6 0 0 0-6 6',
 Maximize2:'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',Minimize2:'M20 4l-7 7M13 5v6h6M4 20l7-7M5 13h6v6',Eraser:'m3 14 10-10 8 8-8 8H9zm6-6 9 9M13 20h9',ImageIcon:'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 6M8 8h.01',Palette:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-2 2-2h2c6 0 5-13-5-13zM7 9h.01M11 6h.01M16 8h.01M6 14h.01',Subscript:'M4 5l9 12M13 5 4 17M17 15c5-4 6 1 2 3l-2 3h5',Superscript:'M4 7l9 13M13 7 4 20M17 4c5-4 6 1 2 3l-2 3h5',
};
const icon=name=>function ToolbarIcon({size=17}){return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;};
export const Bold=icon('Bold'),Italic=icon('Italic'),Underline=icon('Underline'),Strikethrough=icon('Strikethrough'),List=icon('List'),ListOrdered=icon('ListOrdered'),IndentIncrease=icon('IndentIncrease'),IndentDecrease=icon('IndentDecrease'),Quote=icon('Quote'),Link2=icon('Link2'),Unlink=icon('Unlink'),Table=icon('Table'),AlignLeft=icon('AlignLeft'),AlignCenter=icon('AlignCenter'),AlignRight=icon('AlignRight'),AlignJustify=icon('AlignJustify'),FolderOpen=icon('FolderOpen'),Sigma=icon('Sigma'),Undo2=icon('Undo2'),Redo2=icon('Redo2'),Maximize2=icon('Maximize2'),Minimize2=icon('Minimize2'),Eraser=icon('Eraser'),ImageIcon=icon('ImageIcon'),Palette=icon('Palette'),Subscript=icon('Subscript'),Superscript=icon('Superscript');
