import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';

import { Upload, Search, Save, Download, FileJson } from 'lucide-react';

import { api, type LoreChunk, type NPCConfig } from '../../api/schema';

 

const DEFAULT_NPC: NPCConfig = {

  schema_version: '1.0',

  npc_id: 'npc_gareth_blacksmith',

  name: 'Gareth Ironhand',

  role: 'Village Blacksmith',

  location: 'Oakhaven Forge',

  persona: {

    personality: 'Gruff, honest, fiercely loyal to Oakhaven, dislikes nobles.',

    speaking_style: 'Short sentences, medieval tone.',

    knowledge_boundaries: [

      'Has never left the village of Oakhaven.',

      'Knows local history and weaponsmithing, not royal palace politics.',

    ],

    fallback_line: "I wouldn't know anything about that, traveler. Ask someone who leaves the forge.",

  },

  lore_retrieval: {

    world_bible_id: 'oakhaven_lore_v1',

    allowed_tags: ['oakhaven', 'weapons', 'king_aldric', 'local_history'],

    top_k: 4,

    hybrid_weights: { bm25: 0.4, vector: 0.6 },

  },

  auditor_config: {

    enabled: true,

    strict_mode: true,

    auto_correct: true,

    max_retries: 2,

    flag_unsupported_claims: true,

  },

  game_metadata: {

    sprite_key: 'blacksmith_idle',

    spawn_coords: { x: 320, y: 480 },

    interaction_radius: 64,

  },

};

 

export function SetupStudio() {

  // World Bible state

  const [bibleId, setBibleId] = useState('oakhaven_lore_v1');

  const [chunks, setChunks] = useState<LoreChunk[]>([]);

  const [chunkSearch, setChunkSearch] = useState('');

  const [uploadStatus, setUploadStatus] = useState<string>('');

  const [isUploading, setIsUploading] = useState(false);

 

  // NPC Config state

  const [npcs, setNpcs] = useState<NPCConfig[]>([DEFAULT_NPC]);

  const [selectedNpc, setSelectedNpc] = useState<NPCConfig>(DEFAULT_NPC);

  const [saveMessage, setSaveMessage] = useState<string>('');

 

  useEffect(() => {

    api

    .listNpcs()

    .then((list: NPCConfig[]) => {

      if (list.length > 0) {

        setNpcs(list);

        setSelectedNpc(list[0]);

      }

    }).catch(() => {

      // Backend offline fallback: keep DEFAULT_NPC so UI remains usable

    });

  }, []);

 

  const filteredChunks = useMemo(() => {

    const query = chunkSearch.trim().toLowerCase();

    if (!query) return chunks;

    return chunks.filter(

      (c) => c.content.toLowerCase().includes(query) || c.tag.toLowerCase().includes(query)

    );

  }, [chunks, chunkSearch]);

 

  async function handleBibleUpload(e: ChangeEvent<HTMLInputElement>) {

    const file = e.target.files?.[0];

    if (!file) return;

 

    setIsUploading(true);

    setUploadStatus('Uploading and indexing World Bible...');

    try {

      const res = await api.uploadBible(file);

      setBibleId(res.bible_id);

      setUploadStatus(`Indexed "${res.filename}" (${res.chunk_count} chunks)`);

      const fetchedChunks = await api.getChunks(res.bible_id);

      setChunks(fetchedChunks);

    } catch (err) {

      setUploadStatus(err instanceof Error ? err.message : 'Upload failed');

    } finally {

      setIsUploading(false);

    }

  }

 

  async function handleSaveNpc(e: FormEvent) {

    e.preventDefault();

    setSaveMessage('Saving NPC configuration...');

    try {

      const saved = await api.saveNpc(selectedNpc);

      setNpcs((prev) => {

        const exists = prev.some((n) => n.npc_id === saved.npc_id);

        return exists ? prev.map((n) => (n.npc_id === saved.npc_id ? saved : n)) : [...prev, saved];

      });

      setSaveMessage(`Saved ${saved.name} (${saved.npc_id})`);

    } catch (err) {

      setSaveMessage(err instanceof Error ? err.message : 'Could not reach backend');

    }

  }

 

  function handleExportJson() {

    const blob = new Blob([JSON.stringify(selectedNpc, null, 2)], { type: 'application/json' });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download = `${selectedNpc.npc_id}.json`;

    link.click();

    URL.revokeObjectURL(url);

  }

 

  function handleImportJson(e: ChangeEvent<HTMLInputElement>) {

    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {

      try {

        const parsed = JSON.parse(String(reader.result)) as NPCConfig;

        setSelectedNpc(parsed);

        setSaveMessage(`Imported ${parsed.name} from JSON`);

      } catch {

        setSaveMessage('Invalid JSON file');

      }

    };

    reader.readAsText(file);

  }

 

  return (

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

      {/* Left Panel: World Bible Upload & Chunk Preview */}

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">

        <div className="flex items-center justify-between">

          <div>

            <h2 className="text-lg font-semibold text-white">World Bible Lore</h2>

            <p className="text-xs text-slate-400">Active Bible ID: {bibleId}</p>

          </div>

          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-medium text-amber-300">

            {chunks.length} chunks

          </span>

        </div>

 

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-700 bg-slate-950/60 p-6 text-center hover:border-amber-500/60 transition">

          <Upload className="h-6 w-6 text-amber-400 mb-2" />

          <span className="text-sm font-medium text-slate-200">

            {isUploading ? 'Indexing...' : 'Upload .md, .txt, or .pdf World Bible'}

          </span>

          <input

            type="file"

            accept=".md,.txt,.pdf"

            onChange={handleBibleUpload}

            className="hidden"

          />

        </label>

 

        {uploadStatus && <p className="text-xs text-amber-300">{uploadStatus}</p>}

 

        <div className="relative">

          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />

          <input

            type="text"

            value={chunkSearch}

            onChange={(e) => setChunkSearch(e.target.value)}

            placeholder="Filter indexed chunks by keyword or tag..."

            className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"

          />

        </div>

 

        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">

          {filteredChunks.length === 0 ? (

            <p className="text-xs text-slate-500 py-6 text-center">

              No chunks loaded yet. Upload a World Bible to preview indexed passages.

            </p>

          ) : (

            filteredChunks.map((chunk) => (

              <div

                key={chunk.id}

                className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 text-xs space-y-1"

              >

                <div className="flex items-center justify-between text-slate-400">

                  <span>#{chunk.chunk_index}</span>

                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300">

                    {chunk.tag}

                  </span>

                </div>

                <p className="text-slate-200 leading-relaxed">{chunk.content}</p>

              </div>

            ))

          )}

        </div>

      </section>

 

      {/* Right Panel: NPC Configuration Form + Import/Export */}

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">

        <div className="flex flex-wrap items-center justify-between gap-2">

          <h2 className="text-lg font-semibold text-white">NPC Blueprint Editor</h2>

          <div className="flex gap-2">

            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700">

              <FileJson className="h-3.5 w-3.5" />

              <span>Import JSON</span>

              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />

            </label>

            <button

              type="button"

              onClick={handleExportJson}

              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"

            >

              <Download className="h-3.5 w-3.5" />

              <span>Export JSON</span>

            </button>

          </div>

        </div>

 

        {/* Saved NPC Selector */}

        <div className="flex flex-wrap gap-2">

          {npcs.map((npc) => (

            <button

              key={npc.npc_id}

              type="button"

              onClick={() => setSelectedNpc(npc)}

              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${

                selectedNpc.npc_id === npc.npc_id

                  ? 'bg-amber-500 text-slate-950'

                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'

              }`}

            >

              {npc.name}

            </button>

          ))}

        </div>

 

        <form onSubmit={handleSaveNpc} className="space-y-3 text-sm">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            <div>

              <label className="block text-xs text-slate-400 mb-1">NPC Name</label>

              <input

                type="text"

                value={selectedNpc.name}

                onChange={(e) => setSelectedNpc({ ...selectedNpc, name: e.target.value })}

                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"

              />

            </div>

            <div>

              <label className="block text-xs text-slate-400 mb-1">Role</label>

              <input

                type="text"

                value={selectedNpc.role}

                onChange={(e) => setSelectedNpc({ ...selectedNpc, role: e.target.value })}

                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"

              />

            </div>

          </div>

 

          <div>

            <label className="block text-xs text-slate-400 mb-1">Personality</label>

            <input

              type="text"

              value={selectedNpc.persona.personality}

              onChange={(e) =>

                setSelectedNpc({

                  ...selectedNpc,

                  persona: { ...selectedNpc.persona, personality: e.target.value },

                })

              }

              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"

            />

          </div>

 

          <div>

            <label className="block text-xs text-slate-400 mb-1">Fallback Line (Safe Refusal)</label>

            <input

              type="text"

              value={selectedNpc.persona.fallback_line}

              onChange={(e) =>

                setSelectedNpc({

                  ...selectedNpc,

                  persona: { ...selectedNpc.persona, fallback_line: e.target.value },

                })

              }

              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"

            />

          </div>

 

          <div>

            <label className="block text-xs text-slate-400 mb-1">

              Allowed Lore Tags (comma-separated)

            </label>

            <input

              type="text"

              value={selectedNpc.lore_retrieval.allowed_tags.join(', ')}

              onChange={(e) =>

                setSelectedNpc({

                  ...selectedNpc,

                  lore_retrieval: {

                    ...selectedNpc.lore_retrieval,

                    allowed_tags: e.target.value

                      .split(',')

                      .map((t) => t.trim())

                      .filter(Boolean),

                  },

                })

              }

              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"

            />

          </div>

 

          {/* Auditor Toggles */}

          <div className="flex flex-wrap gap-4 pt-1">

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">

              <input

                type="checkbox"

                checked={selectedNpc.auditor_config?.strict_mode ?? true}

                onChange={(e) =>

                  setSelectedNpc({

                    ...selectedNpc,

                    auditor_config: {

                      ...selectedNpc.auditor_config,

                      strict_mode: e.target.checked,

                    },

                  })

                }

              />

              Strict Mode

            </label>

 

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">

              <input

                type="checkbox"

                checked={selectedNpc.auditor_config?.auto_correct ?? true}

                onChange={(e) =>

                  setSelectedNpc({

                    ...selectedNpc,

                    auditor_config: {

                      ...selectedNpc.auditor_config,

                      auto_correct: e.target.checked,

                    },

                  })

                }

              />

              Auto-Correct Loop

            </label>

          </div>

 

          <button

            type="submit"

            className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"

          >

            <Save className="h-4 w-4" />

            <span>Save NPC Configuration</span>

          </button>

 

          {saveMessage && <p className="text-xs text-emerald-300">{saveMessage}</p>}

        </form>

      </section>

    </div>

  );

}




