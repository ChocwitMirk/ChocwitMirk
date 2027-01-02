# puts man.js, face.js and skin.js into the game between two marks
import sys
p=sys.argv[1]; s=open(p).read(); D='/tmp/w/new/'
A="// ===================== the new characters (gcaMan, gcaMug, gcaSkin) =====================\n"; B="// ===================== end of the new characters =====================\n"
code=A+"// (owner: \"match the character shown on the far left of the attached reference image as closely as possible\", and \"Yes, change everyone\")\n"+"".join(open(D+f).read().rstrip()+"\n" for f in ("man.js","face.js","skin.js"))+"window.gcaMan = gcaMan;\n"+B
if A in s: s=s[:s.index(A)]+code+s[s.index(B)+len(B):]
else:
    k="window.gcaBody = gcaBody;"; i=s.index("\n",s.index(k))+1; s=s[:i]+code+s[i:]
open(p,'w').write(s)
