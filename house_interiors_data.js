(() => {
  'use strict';

  /**
   * 10 UNIQUE HOUSE INTERIORS MODULE (house_interiors_data.js)
   * Replaces all legacy procedural wooden-box rooms with 10 full 2688x1512
   * Banana interior paintings, synchronized via normalized UV (0..1) coordinates:
   *  - cottage, barn, blacksmith, tavern, church, guildhall,
   *    woods_cabin, desert_bazaar, frost_igloo, cyber_shop
   *  - ZERO procedural crates/chests/red-block clutter; subtle floor hotspots
   *    anchored directly to the painted furniture in each artwork.
   */

  const GRID_N = 96;
  const CENTER_G = 48;
  const LAND_ELEV_CONST = 5;

  // Spacious ~1.8x-2.2x interior scale paired with 0.65x Hero render scale
  const DRAW_W = 1440;
  const DRAW_H = Math.round(DRAW_W * (1512 / 2688)); // 810 world px
  const CENTER_WX = 0; // (48 - 48) * 16
  const CENTER_SY = (CENTER_G + CENTER_G) * 8 - LAND_ELEV_CONST; // 763
  const DRAW_X = Math.round(CENTER_WX - DRAW_W * 0.50);
  const DRAW_Y = Math.round(CENTER_SY - DRAW_H * 0.50);

  // Realistic indoor RPG proportions:
  // Hero (39px * 1.56 = ~60.8px) matches indoor NPC (44px * 1.35 = ~59.4px -> 1.02x NPC height!)
  const HERO_RENDER_SCALE = 1.56;
  const NPC_RENDER_SCALE = 1.35;
  const HOUSE_SPEED_MUL = 0.72;
  const HOUSE_ZOOM = 1.20;

  let _emptySprite = null;
  function getEmptySprite() {
    if (_emptySprite) return _emptySprite;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 2; c.height = 2;
      _emptySprite = c;
    } else {
      _emptySprite = { width: 2, height: 2 };
    }
    return _emptySprite;
  }

  function gridToUV(gx, gy) {
    const wx = (gx - gy) * 16;
    const sy = (gx + gy) * 8 - LAND_ELEV_CONST;
    return {
      u: (wx - DRAW_X) / DRAW_W,
      v: (sy - DRAW_Y) / DRAW_H
    };
  }

  function uvToGrid(u, v) {
    const wx = DRAW_X + u * DRAW_W;
    const sy = DRAW_Y + v * DRAW_H;
    const diff = wx / 16;
    const sum = (sy + LAND_ELEV_CONST) / 8;
    return {
      gx: Math.round((diff + sum) / 2),
      gy: Math.round((sum - diff) / 2)
    };
  }

  // Test rotated iso-aligned box or ellipse in UV space
  function inWalkZones(u, v, zones) {
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (z.kind === 'ellipse') {
        const du = (u - z.u) / z.ru;
        const dv = (v - z.v) / z.rv;
        if (du * du + dv * dv <= 1.0) return true;
      } else {
        // Rotated isometric rectangle aligned to 2:1 axes (cos≈0.894, sin≈0.447)
        const du = u - z.u;
        const dv = v - z.v;
        const ang = z.ang != null ? z.ang : 0.46; // ~26.5 deg iso floor angle
        const c = Math.cos(ang), s = Math.sin(ang);
        const along = du * c - dv * s;
        const across = du * s + dv * c;
        if (Math.abs(along) <= z.ha && Math.abs(across) <= z.hb) return true;
      }
    }
    return false;
  }

  // =========================================================================
  // 10 HAND-CALIBRATED ROOM CONFIGS (matched to each 2688x1512 painting!)
  // =========================================================================
  const ROOMS = {
    cottage: {
      label: 'COTTAGE',
      portalUV: { u: 0.17, v: 0.77 },
      spawnUV:  { u: 0.23, v: 0.72 },
      walkZones: [
        { u: 0.24, v: 0.70, ha: 0.11, hb: 0.08, ang: 0.46 },  // Entry foyer
        { u: 0.48, v: 0.56, ha: 0.19, hb: 0.12, ang: 0.46 },  // Hearth & kitchen hall
        { u: 0.60, v: 0.58, ha: 0.11, hb: 0.08, ang: 0.46 },  // Hallway to bedroom
        { u: 0.74, v: 0.49, ha: 0.11, hb: 0.08, ang: 0.46 }   // Bedroom rug beside bed
      ],
      npc: {
        u: 0.42, v: 0.56, name: 'Cư Dân Làng',
        lines: [
          'Mời vào nhà nghỉ chân bên bếp lửa ấm áp!',
          'Phòng ngủ phía Đông có giường êm để nghỉ tới Sáng (06:00) hoặc Đêm (20:00).'
        ]
      },
      hotspots: [
        { u: 0.77, v: 0.46, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Ngủ (06:00 / 20:00)' },
        { u: 0.54, v: 0.44, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bếp & Bàn Chế Tạo' },
        { u: 0.72, v: 0.57, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Gia Đình' }
      ]
    },

    barn: {
      label: 'BARN & STABLE',
      portalUV: { u: 0.25, v: 0.76 },
      spawnUV:  { u: 0.34, v: 0.70 },
      walkZones: [
        { u: 0.48, v: 0.58, ha: 0.26, hb: 0.11, ang: 0.46 },  // Wide central barn aisle
        { u: 0.68, v: 0.52, ha: 0.12, hb: 0.09, ang: 0.46 }   // East tack & workbench bay
      ],
      npc: {
        u: 0.54, v: 0.54, name: 'Nông Dân Chăn Nuôi',
        lines: [
          'Kho thóc và chuồng ngựa vừa dọn cỏ mới thơm phức!',
          'Bạn có thể dùng bàn dụng cụ phía Đông để chế tạo hoặc xem bảng việc làng.'
        ]
      },
      hotspots: [
        { u: 0.76, v: 0.50, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Dụng Cụ Nông Trại' },
        { u: 0.62, v: 0.47, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Việc Nông Trại (+Gold)' },
        { u: 0.43, v: 0.64, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Nghỉ Trên Ổ Rơm' }
      ]
    },

    blacksmith: {
      label: 'BLACKSMITH FORGE',
      portalUV: { u: 0.23, v: 0.60 },
      spawnUV:  { u: 0.31, v: 0.63 },
      walkZones: [
        { u: 0.49, v: 0.60, ha: 0.24, hb: 0.15, ang: 0.46 },  // Main forge & anvil floor
        { u: 0.68, v: 0.58, ha: 0.13, hb: 0.11, ang: 0.46 }   // Armory & workbench wing
      ],
      npc: {
        u: 0.44, v: 0.57, name: 'Thợ Rèn Lão Luyện',
        lines: [
          'Lại gần Đe Sắt giữa xưởng bấm [F] để nâng cấp Rìu & Công cụ!',
          'Bàn chế tạo bên phải luôn sẵn sàng để rèn kiếm và giáp trụ.'
        ]
      },
      hotspots: [
        { u: 0.51, v: 0.54, icon: '⚒', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Đe Rèn — Nâng Cấp Công Cụ' },
        { u: 0.73, v: 0.55, icon: '⚔', accent: '#ffd166', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tạo Vũ Khí' },
        { u: 0.73, v: 0.65, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Rương Quặng & Trang Bị' }
      ]
    },

    tavern: {
      label: 'TAVERN & INN',
      portalUV: { u: 0.20, v: 0.82 },
      spawnUV:  { u: 0.28, v: 0.73 },
      walkZones: [
        { u: 0.26, v: 0.74, ha: 0.10, hb: 0.08, ang: 0.46 },  // Entry vestibule
        { u: 0.47, v: 0.56, ha: 0.22, hb: 0.14, ang: 0.46 },  // Main dining & hearth floor
        { u: 0.66, v: 0.57, ha: 0.14, hb: 0.11, ang: 0.46 }   // Bar counter & east aisle
      ],
      npc: {
        u: 0.63, v: 0.53, name: 'Chủ Quán Trọ',
        lines: [
          'Mời ly mật ong ấm bên lò sưởi! Ghé Bảng Tin Đồn ngay lối vào để đọc bí mật 6 hòn đảo.',
          'Quầy rượu luôn bán đủ vật tư thám hiểm và đồ ăn hồi sức!'
        ]
      },
      hotspots: [
        { u: 0.24, v: 0.69, icon: '📜', accent: '#ffd166', interiorAction: 'rumor_board', actionLabel: '[F] Bảng Tin Đồn 6 Đảo' },
        { u: 0.68, v: 0.52, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Quầy Quán Trọ (Mua / Bán)' },
        { u: 0.36, v: 0.45, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Thuê Phòng Nghỉ (06:00 / 20:00)' }
      ]
    },

    church: {
      label: 'CHAPEL & ARCHIVE',
      portalUV: { u: 0.24, v: 0.77 },
      spawnUV:  { u: 0.36, v: 0.69 },
      walkZones: [
        { u: 0.24, v: 0.76, ha: 0.09, hb: 0.07, ang: 0.46 },  // Entrance narthex
        { u: 0.52, v: 0.57, ha: 0.24, hb: 0.08, ang: 0.46 },  // Central red-carpet nave
        { u: 0.34, v: 0.46, ha: 0.13, hb: 0.09, ang: 0.46 },  // Library wing (NW)
        { u: 0.68, v: 0.44, ha: 0.11, hb: 0.09, ang: 0.46 }   // Sanctuary altar dais
      ],
      npc: {
        u: 0.64, v: 0.47, name: 'Học Giả Giữ Đền',
        lines: [
          'Ánh sáng qua khung kính màu lưu giữ lịch sử của 6 Mảnh Lõi Thiên Cầu.',
          'Hãy ghé thư viện phía Tây Bắc để đọc sách cổ mở khóa Lore trong Sổ Tay [J].'
        ]
      },
      hotspots: [
        { u: 0.34, v: 0.44, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Thư Viện Sách Cổ (Lore)' },
        { u: 0.70, v: 0.41, icon: '✦', accent: '#ffe082', interiorAction: 'shard_shelf', actionLabel: '[F] Bàn Thờ Thiên Cầu & Sổ Tay [J]' },
        { u: 0.34, v: 0.55, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Cổ Vật Thánh Đường' }
      ]
    },

    guildhall: {
      label: 'GUILDHALL & MARKET',
      portalUV: { u: 0.17, v: 0.78 },
      spawnUV:  { u: 0.26, v: 0.73 },
      walkZones: [
        { u: 0.26, v: 0.74, ha: 0.12, hb: 0.09, ang: 0.46 },  // Reception lobby
        { u: 0.49, v: 0.55, ha: 0.20, hb: 0.12, ang: 0.46 },  // Great council table hall
        { u: 0.72, v: 0.40, ha: 0.14, hb: 0.10, ang: 0.46 },  // East library & hearth
        { u: 0.66, v: 0.64, ha: 0.16, hb: 0.06, ang: 0.46 }   // South gallery corridor
      ],
      npc: {
        u: 0.32, v: 0.69, name: 'Quản Gia Hội Quán',
        lines: [
          'Chào mừng đến Hội Quán Trung Tâm! Quầy lễ tân luôn tiếp nhận giao dịch và nhiệm vụ đảo.',
          'Phía trên là Phòng Hội Đồng Bản Đồ & Thư Viện Cổ Vật.'
        ]
      },
      hotspots: [
        { u: 0.33, v: 0.67, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Giao Dịch Hội Quán' },
        { u: 0.50, v: 0.53, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Bàn Hội Đồng & Nhiệm Vụ' },
        { u: 0.71, v: 0.39, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Thư Viện & Kệ Mảnh Lõi' },
        { u: 0.57, v: 0.46, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Kho Vật Phẩm Hội Quán' }
      ]
    },

    woods_cabin: {
      label: 'EMERALD WOODS CABIN',
      portalUV: { u: 0.27, v: 0.71 },
      spawnUV:  { u: 0.37, v: 0.63 },
      walkZones: [
        { u: 0.37, v: 0.60, ha: 0.14, hb: 0.10, ang: 0.46 },  // Porch entry & bunk corridor
        { u: 0.54, v: 0.62, ha: 0.14, hb: 0.11, ang: 0.46 },  // Central stone hearth rug
        { u: 0.67, v: 0.51, ha: 0.13, hb: 0.09, ang: 0.46 }   // Herbal alchemy workshop
      ],
      npc: {
        u: 0.55, v: 0.60, name: 'Nhà Thảo Dược Rừng',
        lines: [
          'Hương thảo mộc phơi khô dễ chịu quá phải không?',
          'Bàn giả kim bên phải dùng để chế tạo đồ, còn giường tầng bên trái luôn đón khách nghỉ đêm.'
        ]
      },
      hotspots: [
        { u: 0.66, v: 0.49, icon: '⚗', accent: '#5ce69d', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Giả Kim & Chế Tạo' },
        { u: 0.39, v: 0.43, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Tầng Nghỉ Ngơi' },
        { u: 0.75, v: 0.58, icon: '📖', accent: '#ffe082', interiorAction: 'lore', actionLabel: '[F] Sổ Thảo Dược & Lore' },
        { u: 0.64, v: 0.68, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Thảo Mộc' }
      ]
    },

    desert_bazaar: {
      label: 'DESERT BAZAAR',
      portalUV: { u: 0.22, v: 0.73 },
      spawnUV:  { u: 0.33, v: 0.66 },
      walkZones: [
        { u: 0.46, v: 0.60, ha: 0.24, hb: 0.15, ang: 0.46 },  // Carpeted tea & bazaar hall
        { u: 0.68, v: 0.58, ha: 0.13, hb: 0.10, ang: 0.46 }   // Canopy rest alcove
      ],
      npc: {
        u: 0.55, v: 0.50, name: 'Thương Nhân Sa Mạc',
        lines: [
          'Chào mừng đến Chợ Ốc Đảo! Quầy gia vị có đầy đủ trang bị thám hiểm cho sa mạc.',
          'Nếu mệt mỏi vì bão cát, hãy ngả lưng tại giường rèm phía Đông.'
        ]
      },
      hotspots: [
        { u: 0.60, v: 0.47, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Gia Vị (Mua / Bán)' },
        { u: 0.76, v: 0.56, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Rèm Ốc Đảo' },
        { u: 0.37, v: 0.45, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Rương Thương Đoàn' },
        { u: 0.49, v: 0.60, icon: '📜', accent: '#5ce69d', interiorAction: 'rumor_board', actionLabel: '[F] Bàn Trà & Tin Đồn Sa Mạc' }
      ]
    },

    frost_igloo: {
      label: 'FROST IGLOO',
      portalUV: { u: 0.27, v: 0.72 },
      spawnUV:  { u: 0.37, v: 0.66 },
      walkZones: [
        { kind: 'ellipse', u: 0.51, v: 0.57, ru: 0.23, rv: 0.16 } // Circular igloo floor around hearth
      ],
      npc: {
        u: 0.40, v: 0.55, name: 'Trưởng Làng Cực Băng',
        lines: [
          'Đóng rèm lông lại và sưởi ấm bên nồi súp nóng giữa nhà vòm nhé!',
          'Giường lông thú phía Bắc và rương tiếp tế bên phải luôn mở cho nhà thám hiểm.'
        ]
      },
      hotspots: [
        { u: 0.48, v: 0.41, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Lông Thú (06:00 / 20:00)' },
        { u: 0.50, v: 0.56, icon: '♨️', accent: '#ff9248', interiorAction: 'hotspring', actionLabel: '[F] Ngâm Suối Nóng (Hồi 100% HP & Thể Lực)' },
        { u: 0.66, v: 0.46, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Tiếp Tế Băng Giá' },
        { u: 0.67, v: 0.65, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Nhiệm Vụ Làng Băng' }
      ]
    },

    cyber_shop: {
      label: 'NEON CYBER SHOP',
      portalUV: { u: 0.18, v: 0.74 },
      spawnUV:  { u: 0.26, v: 0.68 },
      walkZones: [
        { u: 0.25, v: 0.69, ha: 0.11, hb: 0.08, ang: 0.46 },  // Entry holo pad
        { u: 0.47, v: 0.56, ha: 0.22, hb: 0.13, ang: 0.46 },  // Neon bar & cyber cafe floor
        { u: 0.66, v: 0.36, ha: 0.14, hb: 0.10, ang: 0.46 },  // Tech lab & armor display
        { u: 0.77, v: 0.45, ha: 0.09, hb: 0.08, ang: 0.46 }   // Sleep capsule bay
      ],
      npc: {
        u: 0.44, v: 0.53, name: 'Kỹ Sư Mạng Neon',
        lines: [
          'Chào mừng đến Neon Cyber Hub! Quầy bar phục vụ giao dịch, còn phòng lab phía Bắc có Terminal AI.',
          'Khoang ngủ sinh học góc Đông giúp bạn tua nhanh sang Đêm hoặc Sáng trong nháy mắt.'
        ]
      },
      hotspots: [
        { u: 0.42, v: 0.49, icon: '🛒', accent: '#38f8ff', interiorAction: 'shop', actionLabel: '[F] Quầy Công Nghệ (Mua / Bán)' },
        { u: 0.64, v: 0.33, icon: '💻', accent: '#ff5ee2', interiorAction: 'cyber_terminal', actionLabel: '[F] Terminal Nhật Ký AI' },
        { u: 0.72, v: 0.59, icon: '⚒', accent: '#ffe082', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Trạm Chế Tạo & Mod' },
        { u: 0.80, v: 0.42, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Khoang Ngủ Sinh Học' }
      ]
    }
  };

  // =========================================================================
  // ROUTE EVERY BUILDING TYPE TO ITS DEDICATED ARCHITECTURE
  // =========================================================================
  function resolveHouseKey(entMeta, rk) {
    const bk = (entMeta && entMeta.buildingKey) ? String(entMeta.buildingKey) : '';
    const grp = (entMeta && (entMeta.interiorGroup || entMeta.poiType)) ? String(entMeta.interiorGroup || entMeta.poiType) : '';

    // 1) Explicit building-key matches first
    if (bk === 'center_meadow' || bk === 'center_foundry') return 'guildhall';
    if (bk === 'center_woods') return 'woods_cabin';
    if (bk === 'center_neon') return 'cyber_shop';
    if (bk === 'center_desert') return 'desert_bazaar';
    if (bk === 'center_frost') return 'frost_igloo';

    if (bk === 'meadow_bakery') return 'cottage';
    if (bk === 'meadow_apothecary' || bk === 'woods_ranger_lodge' || bk === 'woods_mushroom_alchemist') return 'woods_cabin';
    if (bk === 'neon_ramen_shop' || bk === 'neon_cyber_clinic') return 'cyber_shop';
    if (bk === 'desert_spice_house') return 'desert_bazaar';
    if (bk === 'desert_observatory') return 'church';
    if (bk === 'frost_arctic_tavern') return 'tavern';
    if (bk === 'frost_crystal_workshop') return 'frost_igloo';
    if (bk === 'foundry_boiler_smelter' || bk === 'foundry_clockwork_armory') return 'blacksmith';

    // 8 New Pack-2 Biome Buildings
    if (bk === 'frost_barracks') return 'guildhall';
    if (bk === 'frost_bathhouse') return 'frost_igloo';
    if (bk === 'desert_pottery') return 'desert_bazaar';
    if (bk === 'desert_caravanserai') return 'tavern';
    if (bk === 'foundry_depot' || bk === 'foundry_refinery') return 'blacksmith';
    if (bk === 'neon_arcade' || bk === 'neon_drone_garage') return 'cyber_shop';

    if (bk === 'thatched_farmhouse' || bk === 'farmhouse' || bk === 'cottage' || bk === 'village_bakery') return 'cottage';
    if (bk === 'farm_barn' || bk === 'horse_stable' || bk === 'barn' || bk === 'stable' || bk === 'watermill' || bk === 'meadow_windmill') return 'barn';
    if (bk === 'blacksmith_forge' || bk === 'carpenter_shed' || bk === 'steamTower' || bk === 'blacksmith' || bk === 'forge') return 'blacksmith';
    if (bk === 'village_tavern' || bk === 'tavern' || bk === 'inn') return 'tavern';
    if (bk === 'stone_chapel' || bk === 'observatory_library' || bk === 'church' || bk === 'chapel' || bk === 'sanctuary' || bk === 'gazebo') return 'church';
    if (bk === 'guildhall' || bk === 'market_hall' || bk === 'stoneCastle' || bk === 'watchtower' || bk === 'greenhouse' || bk === 'manor') return 'guildhall';
    if (bk === 'apothecary_cottage') return 'woods_cabin';
    if (bk === 'igloo') return 'frost_igloo';
    if (bk === 'tent' || bk === 'desertTemple' || bk === 'marketStall') return 'desert_bazaar';
    if (bk === 'cyberTower' || bk === 'cyberArcade' || bk === 'cyberPlaza') return 'cyber_shop';

    // 2) Biome-specific defaults
    if (rk === 'WOODS') return 'woods_cabin';
    if (rk === 'PYRAMID') return 'desert_bazaar';
    if (rk === 'FROST') return 'frost_igloo';
    if (rk === 'CYBER') return 'cyber_shop';
    if (rk === 'FOUNDRY') return 'blacksmith';

    // 3) Group / POI fallbacks
    if (grp === 'forge') return 'blacksmith';
    if (grp === 'shop') return 'guildhall';
    if (grp === 'shrine') return 'church';
    if (grp === 'lodge') return 'tavern';
    if (grp === 'farm') return 'barn';
    if (grp === 'civic') return 'guildhall';
    return 'cottage';
  }

  function buildHouseInterior(entMeta, surfaceZone, deps) {
    const { T, REGIONS, CHUNK_SIZE = 16 } = deps;
    const rk = (surfaceZone && (surfaceZone.regionKey || surfaceZone.key)) || (entMeta && entMeta.regionKey) || 'MEADOW';
    const houseKey = resolveHouseKey(entMeta, rk);
    const cfg = ROOMS[houseKey] || ROOMS.cottage;

    const N = GRID_N;
    const zChunks = Math.ceil(N / CHUNK_SIZE);
    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const rampMap = new Uint8Array(N * N);
    const propChunks = Array.from({ length: zChunks * zChunks }, () => []);
    const moverChunks = Array.from({ length: zChunks * zChunks }, () => []);

    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const { u, v } = gridToUV(x, y);
        const idx = x * N + y;
        if (inWalkZones(u, v, cfg.walkZones)) {
          tiles[idx] = T.STONE_PLAZA;
          flags[idx] = 1; // Walkable
        } else {
          tiles[idx] = T.VOID;
          flags[idx] = 0; // Wall / furniture / void boundary
        }
      }
    }

    const portal = uvToGrid(cfg.portalUV.u, cfg.portalUV.v);
    const spawn = uvToGrid(cfg.spawnUV.u, cfg.spawnUV.v);

    // Guarantee doorway & spawn pads (3x3) are strictly walkable
    const ensureOpenPad = (pt, rad = 2) => {
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dy = -rad; dy <= rad; dy++) {
          const tx = pt.gx + dx, ty = pt.gy + dy;
          if (tx >= 2 && ty >= 2 && tx < N - 2 && ty < N - 2) {
            tiles[tx * N + ty] = T.STONE_PLAZA;
            flags[tx * N + ty] = 1;
          }
        }
      }
    };
    ensureOpenPad(portal, 2);
    ensureOpenPad(spawn, 2);

    // Register subtle invisible floor hotspots aligned to painted furniture
    const emptySpr = getEmptySprite();
    const hotspots = [];
    for (const hsDef of cfg.hotspots) {
      const pt = uvToGrid(hsDef.u, hsDef.v);
      const gx = Math.max(2, Math.min(N - 3, pt.gx));
      const gy = Math.max(2, Math.min(N - 3, pt.gy));
      const cx = (gx / CHUNK_SIZE) | 0;
      const cy = (gy / CHUNK_SIZE) | 0;
      const hs = {
        gx, gy,
        u: hsDef.u, v: hsDef.v,
        icon: hsDef.icon,
        accent: hsDef.accent,
        sprite: emptySpr,
        ox: 1, oy: 1,
        noShadow: true,
        isHouseHotspot: true,
        isCraftBench: !!hsDef.isCraftBench,
        isCraftingBench: !!hsDef.isCraftBench,
        interiorAction: hsDef.interiorAction,
        actionLabel: hsDef.actionLabel,
        loreKey: rk,
        questBiome: rk,
        chestId: `house_${houseKey}_${(entMeta && entMeta.id) || rk}`
      };
      propChunks[cx * zChunks + cy].push(hs);
      hotspots.push(hs);
    }

    // Place room NPC cleanly on open floor
    const npcPt = uvToGrid(cfg.npc.u, cfg.npc.v);
    ensureOpenPad(npcPt, 1);
    const npcs = [{
      id: 0,
      regionKey: rk,
      name: cfg.npc.name,
      role: (entMeta && entMeta.name) || cfg.label,
      gx: npcPt.gx, gy: npcPt.gy,
      homeX: npcPt.gx, homeY: npcPt.gy,
      tx: npcPt.gx, ty: npcPt.gy,
      radius: 1, facingLeft: false, animT: 0, waitT: 2.2,
      lines: cfg.npc.lines
    }];

    const mmC = document.createElement('canvas');
    mmC.width = 64; mmC.height = 64;
    const mmCtx = mmC.getContext('2d');
    mmCtx.fillStyle = '#16132b'; mmCtx.fillRect(0, 0, 64, 64);
    mmCtx.fillStyle = '#3d3356'; mmCtx.fillRect(10, 14, 44, 36);

    return {
      key: (entMeta && entMeta.id) || `house_${houseKey}`,
      regionKey: rk,
      houseKey,
      foundryTint: rk === 'FOUNDRY' && houseKey === 'blacksmith',
      isCave: true,
      isInterior: true,
      isHouseInterior: true,
      interiorTemplate: houseKey,
      roomLabel: cfg.label,
      caveMeta: entMeta,
      surfaceZone,
      region: Object.assign({}, REGIONS[rk] || {}, {
        name: (entMeta && entMeta.name) || cfg.label,
        sub: cfg.label,
        skyTop: '#16132b', skyBot: '#16132b', bgSolid: '#16132b'
      }),
      size: N,
      chunkCount: zChunks,
      tiles, flags, elevMap, rampMap,
      spawn, portal,
      houseHotspots: hotspots,
      pois: [{ id: (entMeta && entMeta.id) || houseKey, name: (entMeta && entMeta.name) || cfg.label, desc: cfg.label, gx: CENTER_G, gy: CENTER_G, cx: CENTER_G, cy: CENTER_G, found: true }],
      caves: [], enterables: [], npcs,
      propChunks, moverChunks,
      megaLandmarks: [], choppedProps: [], chimneys: [], globalDrones: [],
      minimapBase: mmC
    };
  }

  function renderBackground(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !zone.isHouseInterior) return;
    const hMap = window.GAME_ASSETS && window.GAME_ASSETS.houseInteriors;
    const entry = hMap && (hMap[zone.houseKey] || hMap.cottage);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Solid #16132b backdrop so sky/weather never leak outside the painting
    ctx.fillStyle = '#16132b';
    ctx.fillRect(DRAW_X - 1600, DRAW_Y - 1200, DRAW_W + 3200, DRAW_H + 2400);

    if (entry && entry.img) {
      ctx.drawImage(entry.img, DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    // Warm orange-red Foundry forge glow overlay for Iron Foundry workshops
    if (zone.foundryTint) {
      ctx.fillStyle = 'rgba(255, 104, 40, 0.13)';
      ctx.fillRect(DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    const pulse = 0.55 + 0.45 * Math.sin(now * 0.0045);

    // Subtle floor hotspot rings + minimal icons anchored to painted furniture
    if (Array.isArray(zone.houseHotspots)) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const hs of zone.houseHotspots) {
        const p = gridToWorld(hs.gx, hs.gy);
        const sy = getGroundScreenY(hs.gx, hs.gy, LAND_ELEV, 0);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(p.wx, sy, 18, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 19, 43, 0.40)';
        ctx.fill();
        ctx.strokeStyle = hs.accent || '#f2cc8f';
        ctx.globalAlpha = 0.45 + 0.35 * pulse;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.globalAlpha = 0.90;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = hs.accent || '#fce2a6';
        ctx.fillText(hs.icon || '✦', Math.round(p.wx), Math.round(sy - 1));
        ctx.restore();
      }
    }

    // Soft golden exit rug marker at bottom-left doorway ([F] Ra ngoài)
    if (zone.portal) {
      const ep = gridToWorld(zone.portal.gx, zone.portal.gy);
      const ey = getGroundScreenY(zone.portal.gx, zone.portal.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ep.wx, ey, 26, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 102, ${0.14 + 0.08 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 + 0.3 * pulse})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  window.HOUSE_INTERIORS = {
    ROOMS,
    HERO_RENDER_SCALE,
    NPC_RENDER_SCALE,
    HOUSE_SPEED_MUL,
    HOUSE_ZOOM,
    gridToUV,
    uvToGrid,
    resolveHouseKey,
    buildHouseInterior,
    renderBackground
  };
})();
