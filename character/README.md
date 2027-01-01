# Character 3D Models Folder (`character/`)

अपना custom 3D character model (`.glb` या `.gltf`) सीधे नीचे दिए गए फोल्डर्स में अपलोड कर दें — गेम अपने आप उसे लोड करके डिफ़ॉल्ट कैरेक्टर की जगह रिप्लेस कर देगा!

## Folder Paths (इनमें से कोई भी नाम काम करेगा)

### Boy Character (`लड़का`)
- `character/boy/boy.glb` *(Recommended)*
- `character/boy/model.glb`
- `character/boy/boy.gltf`
- `character/boy.glb`

### Girl Character (`लड़की`)
- `character/girl/girl.glb` *(Recommended)*
- `character/girl/model.glb`
- `character/girl/girl.gltf`
- `character/girl.gltf`

## Features
- **Auto Scale & Grounding:** मॉडल कितना भी बड़ा/छोटा हो, गेम उसे अपने आप **Boy = 1.72m** / **Girl = 1.64m** पर स्केल करके ज़मीन (`y = 0`) पर टिका देगा।
- **Auto Animations:** अगर `.glb` में **Mixamo / Blender / Ready Player Me** की `Idle`, `Walk`, `Run`/`Sprint`, या `Jump` clips हैं, तो गेम अपने आप उन्हें स्मूद crossfade के साथ चला देगा। (Static model होने पर हल्का procedural walk bob चलेगा।)
- **Facing Backward?** Start screen पर `Flip 180°` बटन दिया है जिससे कोई भी उल्टा export किया हुआ मॉडल तुरंत सीधा हो जाएगा।
- **Instant Local Test:** GitHub पर push किए बिना भी start screen के `Upload .glb/.gltf` बटन से आप तुरंत अपने कंप्यूटर/फ़ोन से मॉडल प्रीव्यू कर सकते हैं।

## Included Rigged & Animated Characters
- **`character/boy/boy.glb`** (~2.8 MB, 40K tris) — *The Cutest School Boy Ever!* by [Areebacat123](https://sketchfab.com/Areebacat123) (CC-BY-4.0), rigged with **male CC0 [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) clips**: `Idle` (`idle-a`), `Walk` (`walk`), `Run` (`sprint`), `Jump` (`jump-2`).
- **`character/girl/girl.glb`** (~3.0 MB, 40K tris) — *Anime School Girl* by [suddel13](https://sketchfab.com/suddel13) (CC-BY-4.0), rigged with **female CC0 [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) clips**: `Idle` (`idle-subtle`), `Walk` (`walk-female`), `Run` (`run-female`), `Jump` (`jump-air`).

## Recommended Format (if replacing models)
- **Best:** Single binary `.glb` file (textures embedded inside, `< 15 MB` for fast browser loading).
- `.fbx` / `.obj` मॉडल हो तो उसे Blender या Mixamo से `.glb` में export करके डालें।

