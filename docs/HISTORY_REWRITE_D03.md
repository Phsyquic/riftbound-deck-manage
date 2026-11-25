# D03 history rewrite map

The 28 original linear commits were rewritten locally on 2026-11-25. Author
and committer names, messages, timestamps, chronology and project content were
preserved, except for the authorized privacy sanitation and the necessary
updates to commit references. Both author and committer email now use the
account's official noreply address. The private path was replaced by
`<ruta-local-del-repositorio>` in every snapshot where it existed.

The original repository remains only in the private external mirror documented
in the D03 agent record. It must not be published or deleted as part of D03.

| Original commit | Rewritten commit | Preserved message |
| --- | --- | --- |
| `e793de2cb139f26f03366977d15719c95b91b056` | `a028894210e551e0115e8d0a76079107fb4c89af` | `chore: establish reproducible project baseline` |
| `8522cc338a0f470e9739475c8e3d65e77a8e8c67` | `0dd86125a1ec8841dbfa89bb0b4a78e9226b92d0` | `chore: configure project agent workflow` |
| `0bd66fbf29c8309f419ddc08b692b4057b597fa9` | `b984ebd386556b186e369b82a59f98f9aa05daff` | `docs: approve A02 native agent validation` |
| `2a66dff3895e5dd4c0d7f4a5e9a1c375970f7ffb` | `0d4eb5894404000667eb01033ac5dd198f199e2a` | `chore: add lint and comprehensive typecheck for phase A` |
| `cef6682258ef928164661368e5c6411204566f3a` | `02166bb610497e3093805168aebc8795893e0d80` | `docs: record A03 independent review and close phase A` |
| `a1618373011539c9b1ea5906739ef2701ef7f82a` | `adf6ef41aa9e9d4267d312f14e7e3fe0ae66ab8b` | `feat: migrate application to Next.js App Router (B01)` |
| `6451662b9d2c5b3f04a2185d7d8f200376460e00` | `d65fc6a3b06d0303fe81efc34953ff28d25fc130` | `docs: record B01 independent PASS and close migration` |
| `4b98e5dc32da0a6b9bc7fd0e9944245d05a86246` | `6a9ad6351233d22cb604e760ce7e7f514095d83c` | `feat: add App Router navigation for decks (B02)` |
| `0efb8a1fde9800ae10c0b87a199b1c48dec2703d` | `dbb1a4ecf444da821cffd8b61ba1f6274d1cf43f` | `docs: record B02 independent PASS and close routing` |
| `f7b302e978fae449ee032a635a4a28c72c841b98` | `5158464645051adf35241624dea3550c2a2cb94c` | `test: verify browser integrations in production (B03)` |
| `186158373293aeb9142fdabf71c10f8344741496` | `8a730bbfba957400b2caaaf8670170ca89aa61a9` | `docs: record B03 PASS and close phase B` |
| `bf777ccaf00d8c594f1353f7c971a1986437c6e1` | `27dcd97d6b487d33c1ad15707a7276e9aeb02db6` | `feat: add secure Supabase deck schema (C01)` |
| `3b6bb49e733aea249ab4c0ba58e2727a2144c30b` | `86733d4e82a166ad9639e03de6dc0b971a5e7cd0` | `docs: record C01 blocked SQL validation` |
| `cba0c3a3e7d1c86d470ec821c34ec76a95c06dd6` | `f0cef3af0e67847b8302d0f4fe9fc735b48a6efb` | `fix: preserve exact deck entry text in C01` |
| `9e0bbd5793193265def02c4fbcfdd2c46ba6e4d4` | `a8fd7ecad0e448b6f333309b035716373ab74271` | `docs: record C01 PASS and close task` |
| `b00bcecb62a8e518f2457c98dd502b06f307de20` | `1c211e527f2d587963d76fab060804e9f254faa1` | `feat: add local Supabase authentication (C02)` |
| `11e3f5d30fd50a109c3da21bd21eef590fc4b3fc` | `a1887dade1e2c3d625f04d703aa24ac8dbf21234` | `docs: record C02 PASS and close task` |
| `025dabeb7b6860d9fc5ae83aae1fbb227c8faaa9` | `c04287b8517d6cca3140aa55d2f9dec642713231` | `feat: add remote deck repository (C03)` |
| `008642ea7ee9a00896160630ce2a0be04f9a6171` | `d8f275cb0a80169a4da91825edf6434e3e5d5565` | `docs: record C03 PASS and close task` |
| `a140e853ccfda61cc86b94da86abe68f7f04f6f9` | `38d06a9b1b9772525f913f43576795611e9d72b6` | `security: harden deck authorization (C04)` |
| `c0ad6423703d752b0701af3e2fa3d7808c2afb36` | `bf67d191d8decd323becd335516f20fd5c614716` | `docs: record C04 security PASS` |
| `e3f78038d9a116d92e727b17539791d28814b4db` | `8d8e5420749c29dc8ed770f8e75e8623bf92919d` | `feat: transfer local decks to Supabase (C05)` |
| `b6481ccf4b96dcb7a815aa8567249ad8967c54ae` | `71f3a051e4831d0a053aa77abf5241d15c0455d1` | `docs: record C05 PASS and close phase C` |
| `48f2d87e97bd0a739820bd5bc8c287423388f2b7` | `0b644e52336243a05857a8128cec49e0da253c1e` | `ci: verify production build and local Supabase (D01)` |
| `9d4514b9f39df52a63592e45b87f3affedc43572` | `b6d2a4d626ccfee32790a7f488e5eae0b7f4071c` | `ci: suppress local Supabase credentials` |
| `79951a2ee45b4816922e97b3a960b745f38ae00f` | `9fe9b920d031038599ca822654df4470e72cefa1` | `docs: record D01 CI PASS` |
| `cb274e8876b909d2f3d6f4c89ea2cca958aad132` | `a18944148ab328210ca420b6bad96b97d62d8848` | `docs: prepare D02 evaluator delivery` |
| `180c1d4f8e42b15f5747e569edbca95117669e25` | `4a22927ab81a1e437ccd11e1422997d9fb4799bd` | `docs: record D02 documentation PASS` |

All ordinary documentation and evidence references now point to rewritten
commits. Original hashes appear only in this explicit correspondence table.
