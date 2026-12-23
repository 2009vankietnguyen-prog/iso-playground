(() => {
  'use strict';

  /**
   * 32 UNIQUE ARCHITECTURE-MATCHED HOUSE INTERIORS (house_interiors_data.js — v27)
   * Every enterable building across Central Meadow (21), Emerald Woods (5) & Sunken Pyramid (6)
   * has its own 1-to-1 bespoke interior painting whose geometric floorplan strictly matches
   * the building's exterior architecture (Circular Towers, Octagonal Domes, Hexagonal Watchtowers,
   * Cruciform Chapel, Keyhole Observatory, Figure-8 Treehouse, U-Shape Courtyard Villa,
   * L-Shape Inns/Halls, and Long 2:1 Rectangular Barns/Stables/Markets/Temples)!
   */

  const GRID_N = 96;
  const CENTER_G = 48;
  const LAND_ELEV_CONST = 5;

  const DRAW_W = 1440;
  const DRAW_H = Math.round(DRAW_W * (1512 / 2688)); // 810 world px (16:9 exact)
  const CENTER_WX = 0;
  const CENTER_SY = (CENTER_G + CENTER_G) * 8 - LAND_ELEV_CONST; // 763
  const DRAW_X = Math.round(CENTER_WX - DRAW_W * 0.50);
  const DRAW_Y = Math.round(CENTER_SY - DRAW_H * 0.50);

  const HERO_RENDER_SCALE = 1.52;
  const NPC_RENDER_SCALE = 1.32;
  const HOUSE_SPEED_MUL = 0.72;
  const HOUSE_ZOOM = 1.18;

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

  // Exact 2:1 isometric shape test in 16:9 UV space (dv/du = 8/9 along isometric axes!)
  function pointInShape(u, v, z) {
    if (z.kind === 'ellipse') {
      const du = (u - z.u) / z.ru;
      const dv = (v - z.v) / z.rv;
      return (du * du + dv * dv) <= 1.0;
    }
    if (z.kind === 'isoRect') {
      // Exact 2:1 isometric axes in 16:9 UV space:
      // NE axis (bottom-left -> top-right): du > 0, dv < 0
      // SE axis (top-left -> bottom-right): du > 0, dv > 0
      const du = u - z.u;
      const dv = v - z.v;
      const aNE = du * 0.80 - dv * 0.90;
      const aSE = du * 0.80 + dv * 0.90;
      return Math.abs(aNE) <= z.hNE && Math.abs(aSE) <= z.hSE;
    }
    const du = u - z.u;
    const dv = v - z.v;
    const ang = z.ang != null ? z.ang : 0.46;
    const c = Math.cos(ang), s = Math.sin(ang);
    const along = du * c - dv * s;
    const across = du * s + dv * c;
    return Math.abs(along) <= z.ha && Math.abs(across) <= z.hb;
  }

  function inWalkZones(u, v, zones, excludes) {
    let inside = false;
    for (let i = 0; i < zones.length; i++) {
      if (pointInShape(u, v, zones[i])) { inside = true; break; }
    }
    if (!inside) return false;
    if (Array.isArray(excludes)) {
      for (let i = 0; i < excludes.length; i++) {
        if (pointInShape(u, v, excludes[i])) return false;
      }
    }
    return true;
  }

  // =========================================================================
  // ALL 32 UNIQUE ARCHITECTURE-MATCHED INTERIORS (MEADOW 21 + WOODS 5 + PYRAMID 6)
  // =========================================================================
  const ROOMS = {
    // -----------------------------------------------------------------------
    // A. CENTRAL MEADOW (21 UNIQUE BUILDINGS)
    // -----------------------------------------------------------------------
    center_meadow: {
      label: 'TRUNG TÂM THẢO NGUYÊN',
      portalUV: { u: 0.35, v: 0.82 },
      spawnUV:  { u: 0.41, v: 0.76 },
      walkZones: [
        { kind: 'isoRect', u: 0.50, v: 0.62, hNE: 0.25, hSE: 0.14 }, // Main blue-carpet council hall
        { kind: 'ellipse', u: 0.29, v: 0.62, ru: 0.14, rv: 0.12 },   // Left curved hearth lounge
        { kind: 'isoRect', u: 0.68, v: 0.68, hNE: 0.14, hSE: 0.13 }  // Right reception alcove
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.53, v: 0.63, hNE: 0.07, hSE: 0.05 }  // Council map table
      ],
      npc: {
        u: 0.66, v: 0.68, name: 'Quản Gia Đại Sảnh',
        lines: [
          'Chào mừng đến Trung Tâm Thảo Nguyên! Phía trái là sảnh lò sưởi nghỉ ngơi, phía phải là điện pha lê lõi.',
          'Bạn có thể cất đồ vào Rương Kho 24 Ô hoặc dùng Bàn Hội Đồng để xem hành trình 6 Mảnh Lõi!'
        ]
      },
      hotspots: [
        { u: 0.74, v: 0.48, icon: '✦', accent: '#5ef2ff', interiorAction: 'shard_shelf', actionLabel: '[F] Điện Pha Lê & Sổ Tay [J]' },
        { u: 0.48, v: 0.66, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Hội Đồng & Chế Tạo' },
        { u: 0.25, v: 0.58, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Nghỉ Bên Lò Sưởi (06:00 / 20:00)' },
        { u: 0.70, v: 0.72, icon: '📦', accent: '#ffd166', interiorAction: 'stash', actionLabel: '[F] Rương Kho Cất Đồ (24 Ô)' }
      ]
    },

    market_hall: {
      label: 'GRAND MARKET HALL',
      portalUV: { u: 0.24, v: 0.80 },
      spawnUV:  { u: 0.31, v: 0.74 },
      walkZones: [
        { kind: 'isoRect', u: 0.51, v: 0.58, hNE: 0.36, hSE: 0.11 }  // Long 2:1 cobblestone market aisle
      ],
      npc: {
        u: 0.46, v: 0.56, name: 'Thương Nhân Trưởng Chợ',
        lines: [
          'Chợ Lồng Thảo Nguyên bày bán đủ nông sản tươi, bình thuốc và vật tư thám hiểm!',
          'Dọc hai bên sạp mái sọc xanh đỏ đều có thể mua bán lấy Gold ngay lập tức.'
        ]
      },
      hotspots: [
        { u: 0.38, v: 0.63, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Sạp Trái Cây & Vật Tư (Mua / Bán)' },
        { u: 0.62, v: 0.47, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Sạp Gia Vị & Thuốc (Mua / Bán)' },
        { u: 0.72, v: 0.40, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Rương Hàng Tồn Kho' }
      ]
    },

    meadow_guild_lodge: {
      label: 'HỘI QUÁN MẠO HIỂM GIẢ',
      portalUV: { u: 0.28, v: 0.80 },
      spawnUV:  { u: 0.35, v: 0.74 },
      walkZones: [
        { kind: 'isoRect', u: 0.52, v: 0.60, hNE: 0.30, hSE: 0.15 }  // Long 2:1 guild hall floor
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.52, v: 0.57, hNE: 0.11, hSE: 0.04 }  // Long oak banquet table
      ],
      npc: {
        u: 0.39, v: 0.69, name: 'Hội Trưởng Thợ Săn',
        lines: [
          'Hội Quán Mạo Hiểm Giả luôn chào đón những chiến binh gan dạ nhất Central Meadow!',
          'Xem Bảng Tin Đồn treo tường bên trái hoặc nhận hợp đồng săn quái kiếm bộn Gold.'
        ]
      },
      hotspots: [
        { u: 0.31, v: 0.67, icon: '📜', accent: '#ffd166', interiorAction: 'rumor_board', actionLabel: '[F] Bảng Tin Đồn & Truy Nã' },
        { u: 0.58, v: 0.64, icon: '⚔', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Hợp Đồng Thợ Săn (+Gold)' },
        { u: 0.68, v: 0.51, icon: '📦', accent: '#7ce8ff', interiorAction: 'stash', actionLabel: '[F] Kho Chiến Lợi Phẩm Hội' }
      ]
    },

    stone_chapel: {
      label: 'NHÀ NGUYỆN ĐÁ',
      portalUV: { u: 0.27, v: 0.79 },
      spawnUV:  { u: 0.34, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.47, v: 0.63, hNE: 0.26, hSE: 0.06 }, // Central red-carpet nave
        { kind: 'isoRect', u: 0.57, v: 0.53, hNE: 0.09, hSE: 0.20 }  // Cross transept wings (NW <-> SE!)
      ],
      npc: {
        u: 0.62, v: 0.49, name: 'Tu Sĩ Giữ Đền',
        lines: [
          'Ánh nắng xuyên qua ô kính màu mang lại bình yên giữa hành trình diệt Boss.',
          'Bạn có thể đọc cổ thư ở gian ngang phía Bắc hoặc cầu nguyện hồi phục sức lực tại bệ thờ.'
        ]
      },
      hotspots: [
        { u: 0.64, v: 0.46, icon: '✦', accent: '#ffe082', interiorAction: 'hotspring', actionLabel: '[F] Bàn Thờ Thánh (Hồi 100% HP/STA)' },
        { u: 0.44, v: 0.42, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Cổ Thư Thánh Đường (Lore)' },
        { u: 0.72, v: 0.64, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Hòm Công Đức Cổ Vật' }
      ]
    },

    farm_barn: {
      label: 'KHO THÓC NÔNG TRẠI',
      portalUV: { u: 0.28, v: 0.81 },
      spawnUV:  { u: 0.35, v: 0.75 },
      walkZones: [
        { kind: 'isoRect', u: 0.51, v: 0.62, hNE: 0.29, hSE: 0.13 }  // Long 2:1 barn floor
      ],
      npc: {
        u: 0.48, v: 0.62, name: 'Lão Nông Thảo Nguyên',
        lines: [
          'Kho thóc vừa thu hoạch đầy ắp rơm vàng và lúa mì mới!',
          'Cần nghỉ tạm trên ổ rơm hay chế tạo nông cụ thì cứ tự nhiên nhé.'
        ]
      },
      hotspots: [
        { u: 0.60, v: 0.55, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Dụng Cụ Nông Trại' },
        { u: 0.42, v: 0.68, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Ngả Lưng Trên Ổ Rơm' },
        { u: 0.70, v: 0.54, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Thóc & Tiếp Tế' }
      ]
    },

    horse_stable: {
      label: 'CHUỒNG NGỰA',
      portalUV: { u: 0.24, v: 0.80 },
      spawnUV:  { u: 0.31, v: 0.75 },
      walkZones: [
        { kind: 'isoRect', u: 0.53, v: 0.60, hNE: 0.34, hSE: 0.08 }  // Long 2.2:1 cobblestone corridor!
      ],
      npc: {
        u: 0.49, v: 0.62, name: 'Người Chăm Ngựa',
        lines: [
          '3 gian chuồng dài thẳng tắp, rơm lót lúc nào cũng khô ráo thơm tho.',
          'Ghé bảng việc cuối hành lang nếu bạn muốn nhận thêm việc vặt kiếm Gold!'
        ]
      },
      hotspots: [
        { u: 0.45, v: 0.63, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Việc Chuồng Ngựa (+Gold)' },
        { u: 0.68, v: 0.50, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Hòm Yên Cương & Vật Tư' },
        { u: 0.33, v: 0.71, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Nghỉ Chân Tại Chuồng Ngựa' }
      ]
    },

    carpenter_shed: {
      label: 'XƯỞNG MỘC',
      portalUV: { u: 0.31, v: 0.79 },
      spawnUV:  { u: 0.38, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.52, v: 0.63, hNE: 0.23, hSE: 0.14 }  // Compact 3:2 timber workshop
      ],
      npc: {
        u: 0.44, v: 0.56, name: 'Bác Thợ Mộc',
        lines: [
          'Mùi gỗ sồi mới bào lúc nào cũng dễ chịu! Đủ gỗ thì đem tới bàn bào ở giữa mà chế tạo.',
          'Bánh xe ngựa góc phải sắp đóng xong rồi đấy.'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.60, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Bào & Chế Tạo Gỗ' },
        { u: 0.67, v: 0.56, icon: '🔥', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Máy Tiện & Cường Hóa Công Cụ' },
        { u: 0.60, v: 0.70, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Thùng Ván Gỗ Quý' }
      ]
    },

    thatched_farmhouse: {
      label: 'NHÀ TRANH NÔNG DÂN',
      portalUV: { u: 0.32, v: 0.79 },
      spawnUV:  { u: 0.39, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.53, v: 0.63, hNE: 0.22, hSE: 0.14 }  // Cozy 3:2 thatched cottage
      ],
      npc: {
        u: 0.48, v: 0.60, name: 'Chủ Nhà Tranh',
        lines: [
          'Nồi súp trên bếp lửa lúc nào cũng sôi lục bục, mùi bánh táo thơm khắp nhà!',
          'Mệt thì cứ ngả lưng ở chiếc giường chăn chắp vá góc phải nha.'
        ]
      },
      hotspots: [
        { u: 0.41, v: 0.55, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bếp Vạc Súp & Chế Tạo' },
        { u: 0.68, v: 0.62, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Chăn Chắp Vá' },
        { u: 0.57, v: 0.51, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Kệ Mứt & Rương Gia Đình' }
      ]
    },

    watchtower: {
      label: 'THÁP CANH CỔNG',
      portalUV: { u: 0.34, v: 0.82 },
      spawnUV:  { u: 0.40, v: 0.75 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.66, ru: 0.19, rv: 0.17 }    // STRICTLY CIRCULAR stone tower floor!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.49, v: 0.65, ru: 0.06, rv: 0.05 }    // Round tactical map table in center
      ],
      npc: {
        u: 0.43, v: 0.61, name: 'Đội Trưởng Canh Cổng',
        lines: [
          'Lòng tháp đá hình trụ giúp quan sát cả 360 độ tường thành!',
          'Kiểm tra sa bàn chiến thuật ở giữa phòng hoặc rương quân nhu góc Đông Nam.'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.67, icon: '📜', accent: '#ffd166', interiorAction: 'rumor_board', actionLabel: '[F] Sa Bàn Chiến Thuật & Tin Đồn' },
        { u: 0.59, v: 0.58, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Gác Đêm' },
        { u: 0.61, v: 0.74, icon: '◆', accent: '#ff9248', interiorAction: 'chest', actionLabel: '[F] Rương Quân Nhu Tháp Canh' }
      ]
    },

    meadow_windmill: {
      label: 'CỐI XAY GIÓ',
      portalUV: { u: 0.34, v: 0.83 },
      spawnUV:  { u: 0.40, v: 0.75 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.67, ru: 0.20, rv: 0.16 }    // STRICTLY CIRCULAR windmill floor!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.62, ru: 0.05, rv: 0.04 },   // Central wooden gear axle
        { kind: 'ellipse', u: 0.60, v: 0.70, ru: 0.07, rv: 0.06 }    // Stone millstone
      ],
      npc: {
        u: 0.42, v: 0.66, name: 'Thợ Xay Bột Gió',
        lines: [
          'Trục bánh răng gỗ khổng lồ ở giữa quay suốt ngày đêm nhờ gió thảo nguyên!',
          'Bột lúa mì xay xong chảy thẳng xuống hộc gỗ bên phải đó.'
        ]
      },
      hotspots: [
        { u: 0.57, v: 0.73, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Cối Xay Đá & Chế Tạo' },
        { u: 0.39, v: 0.58, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Thùng Bột & Ngũ Cốc' },
        { u: 0.60, v: 0.54, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Đơn Giao Bột Làng (+Gold)' }
      ]
    },

    meadow_grand_greenhouse: {
      label: 'NHÀ KÍNH THẢO DƯỢC',
      portalUV: { u: 0.34, v: 0.82 },
      spawnUV:  { u: 0.40, v: 0.75 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.67, ru: 0.19, rv: 0.16 }    // OCTAGONAL conservatory brick walkway!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.64, ru: 0.07, rv: 0.06 }    // Central octagonal stone fountain!
      ],
      npc: {
        u: 0.40, v: 0.60, name: 'Nhà Thực Vật Hoàng Gia',
        lines: [
          'Vòm kính 8 cạnh giữ nắng ấm quanh năm cho các giống hoa phát sáng quý hiếm.',
          'Uống nước từ đài phun nước bát giác ở giữa giúp hồi đầy thể lực cực nhanh!'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.72, icon: '♨️', accent: '#5ef2ff', interiorAction: 'hotspring', actionLabel: '[F] Đài Phun Nước Thảo Dược (Hồi 100%)' },
        { u: 0.61, v: 0.58, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Mua Bán Thảo Mộc & Bình Thuốc' },
        { u: 0.61, v: 0.76, icon: '📖', accent: '#ffe082', interiorAction: 'lore', actionLabel: '[F] Nhật Ký Thực Vật Cổ (Lore)' }
      ]
    },

    meadow_clocktower: {
      label: 'THÁP ĐỒNG HỒ HOÀNG GIA',
      portalUV: { u: 0.39, v: 0.82 },
      spawnUV:  { u: 0.43, v: 0.76 },
      walkZones: [
        { kind: 'isoRect', u: 0.51, v: 0.71, hNE: 0.15, hSE: 0.13 }  // Compact narrow tall tower floor
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.51, v: 0.70, hNE: 0.055, hSE: 0.05 } // Central brass pendulum pit!
      ],
      npc: {
        u: 0.59, v: 0.66, name: 'Nghệ Nhân Đồng Hồ',
        lines: [
          'Đứng ngay dưới mặt kính đồng hồ khổng lồ nghe tiếng bánh răng đồng chạy cực đã tai!',
          'Cẩn thận đừng bước hụt xuống hố con lắc ở giữa sàn — muốn tua ngày/đêm cứ dùng bàn điều chỉnh giờ.'
        ]
      },
      hotspots: [
        { u: 0.62, v: 0.65, icon: '⏳', accent: '#ffd166', interiorAction: 'sleep', actionLabel: '[F] Bàn Chỉnh Giờ (06:00 / 20:00)' },
        { u: 0.43, v: 0.62, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Bản Vẽ Cơ Khí Hoàng Gia (Lore)' },
        { u: 0.56, v: 0.77, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tác Đồng Hồ' }
      ]
    },

    meadow_cozy_inn: {
      label: 'QUÁN TRỌ GỖ THẢO NGUYÊN',
      portalUV: { u: 0.23, v: 0.80 },
      spawnUV:  { u: 0.29, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.40, v: 0.62, hNE: 0.20, hSE: 0.14 }, // Left tavern & hearth wing
        { kind: 'isoRect', u: 0.55, v: 0.62, hNE: 0.08, hSE: 0.07 }, // Archway corridor
        { kind: 'isoRect', u: 0.69, v: 0.65, hNE: 0.15, hSE: 0.12 }  // Right L-shaped bedroom wing!
      ],
      npc: {
        u: 0.45, v: 0.51, name: 'Chủ Quán Trọ',
        lines: [
          'Cánh trái là phòng uống rượu ấm cúng bên lò sưởi, đi qua vòm cửa bên phải là cánh phòng ngủ cực chill!',
          'Ghé quầy rượu mua thức ăn hoặc vào phòng trong đánh một giấc tới sáng nha.'
        ]
      },
      hotspots: [
        { u: 0.47, v: 0.52, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Quầy Rượu & Đồ Ăn (Mua / Bán)' },
        { u: 0.72, v: 0.59, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Phòng Trọ (06:00 / 20:00)' },
        { u: 0.34, v: 0.54, icon: '📜', accent: '#ffd166', interiorAction: 'rumor_board', actionLabel: '[F] Tin Đồn Khách Bộ Hành' },
        { u: 0.63, v: 0.74, icon: '📦', accent: '#ffe082', interiorAction: 'stash', actionLabel: '[F] Tủ Hành Lý Khách Trọ' }
      ]
    },

    meadow_bakery: {
      label: 'TIỆM BÁNH THẢO NGUYÊN',
      portalUV: { u: 0.34, v: 0.79 },
      spawnUV:  { u: 0.40, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.53, v: 0.65, hNE: 0.22, hSE: 0.15 }  // 3:2 checkered tile bakery
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.49, v: 0.60, hNE: 0.08, hSE: 0.04 }  // Bread display counter
      ],
      npc: {
        u: 0.46, v: 0.56, name: 'Thợ Làm Bánh',
        lines: [
          'Bánh mì giòn và bánh táo vừa ra khỏi lò gạch đỏ rực luôn nè!',
          'Mua sẵn ít bánh mang theo để hồi Energy & HP nhanh khi đi rừng sâu.'
        ]
      },
      hotspots: [
        { u: 0.51, v: 0.63, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Bánh Nóng (Mua / Bán)' },
        { u: 0.39, v: 0.56, icon: '⚒', accent: '#ff9248', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Lò Gạch Nướng Bánh & Chế Tạo' },
        { u: 0.66, v: 0.66, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Thùng Bột Mì Thượng Hạng' }
      ]
    },

    meadow_apothecary: {
      label: 'HIỆU THUỐC THẢO MỘC',
      portalUV: { u: 0.34, v: 0.78 },
      spawnUV:  { u: 0.41, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.54, v: 0.65, hNE: 0.21, hSE: 0.14 }  // 3:2 bright herbal shop
      ],
      npc: {
        u: 0.49, v: 0.59, name: 'Dược Sĩ Thảo Mộc',
        lines: [
          'Hiệu thuốc có đủ bình Máu, Mana và Thể Lực chưng cất từ hoa oải hương thảo nguyên.',
          'Bạn cũng có thể mượn bàn cân đồng để tự điều chế thuốc tại chỗ.'
        ]
      },
      hotspots: [
        { u: 0.52, v: 0.63, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Quầy Bình Thuốc (Mua / Bán)' },
        { u: 0.41, v: 0.58, icon: '⚗', accent: '#7ce8ff', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Điều Chế Dược Phẩm' },
        { u: 0.66, v: 0.66, icon: '📖', accent: '#ffe082', interiorAction: 'lore', actionLabel: '[F] Sách Dược Liệu Thảo Nguyên' }
      ]
    },

    blacksmith_forge: {
      label: 'MEADOW BLACKSMITH FORGE',
      portalUV: { u: 0.35, v: 0.78 },
      spawnUV:  { u: 0.42, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.53, v: 0.64, hNE: 0.22, hSE: 0.15 }  // Open-front stone forge floor
      ],
      npc: {
        u: 0.46, v: 0.59, name: 'Thợ Rèn Lão Luyện',
        lines: [
          'Lửa lò đang đỏ rực! Đem vũ khí và Đá Cường Hóa lại đe sắt ở giữa xưởng bấm [F] để đập cấp ngay!',
          'Thùng nước tôi thép và giá vũ khí luôn sẵn sàng phục vụ chiến binh.'
        ]
      },
      hotspots: [
        { u: 0.51, v: 0.62, icon: '🔥', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Đe Sắt — Cường Hóa Vũ Khí & Giáp' },
        { u: 0.63, v: 0.55, icon: '⚔', accent: '#ffd166', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Giá Rèn — Chế Tạo Vũ Khí' },
        { u: 0.58, v: 0.74, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Rương Phôi Thép & Quặng' }
      ]
    },

    observatory_library: {
      label: 'ĐÀI THIÊN VĂN & THƯ VIỆN',
      portalUV: { u: 0.27, v: 0.80 },
      spawnUV:  { u: 0.34, v: 0.74 },
      walkZones: [
        { kind: 'isoRect', u: 0.40, v: 0.66, hNE: 0.18, hSE: 0.13 }, // Left rectangular mahogany library hall
        { kind: 'ellipse', u: 0.69, v: 0.55, ru: 0.14, rv: 0.12 }    // Right circular domed observatory tower!
      ],
      npc: {
        u: 0.64, v: 0.57, name: 'Thiên Văn Gia Cổ Đại',
        lines: [
          'Cánh trái là thư viện lưu trữ hàng nghìn cuộn giấy, còn tháp tròn bên phải đặt kính viễn vọng soi các chòm sao.',
          'Đồn rằng có một vết nứt vũ trụ bí ẩn ở rìa Đông Nam Central Meadow chỉ mở khi hạ đủ 9 Boss tầng...'
        ]
      },
      hotspots: [
        { u: 0.67, v: 0.54, icon: '✦', accent: '#5ef2ff', interiorAction: 'shard_shelf', actionLabel: '[F] Quả Cầu Tinh Tú & Sổ Tay [J]' },
        { u: 0.41, v: 0.62, icon: '📖', accent: '#ffe082', interiorAction: 'lore', actionLabel: '[F] Tủ Sách Cổ Đại (Mở Lore)' },
        { u: 0.74, v: 0.48, icon: '📜', accent: '#c77dff', interiorAction: 'rumor_board', actionLabel: '[F] Kính Viễn Vọng & Bí Mật Vũ Trụ' }
      ]
    },

    apothecary_cottage: {
      label: 'NHÀ THUỐC RỪNG SÂU',
      portalUV: { u: 0.28, v: 0.79 },
      spawnUV:  { u: 0.35, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.47, v: 0.62, hNE: 0.21, hSE: 0.14 }, // Main cauldron hearth room
        { kind: 'isoRect', u: 0.71, v: 0.66, hNE: 0.13, hSE: 0.11 }  // Protruding L-alcove herb shelves
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.48, v: 0.56, ru: 0.05, rv: 0.04 }    // Bubbling green cauldron
      ],
      npc: {
        u: 0.43, v: 0.62, name: 'Phù Thủy Thảo Dược',
        lines: [
          'Bạn tìm được tận ngôi nhà thuốc ẩn giữa rừng Đông Nam cơ à? Khá khen!',
          'Vạc thuốc xanh đang sôi — có thể điều chế độc dược mạnh hoặc mua lọ thuốc hiếm ở góc phải.'
        ]
      },
      hotspots: [
        { u: 0.48, v: 0.62, icon: '⚗', accent: '#52ff9a', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Vạc Giả Kim & Chế Tạo' },
        { u: 0.70, v: 0.63, icon: '🛒', accent: '#c77dff', interiorAction: 'shop', actionLabel: '[F] Kệ Thuốc Bí Truyền (Mua / Bán)' },
        { u: 0.38, v: 0.68, icon: '📖', accent: '#ffe082', interiorAction: 'lore', actionLabel: '[F] Sách Ma Dược Cổ (Lore)' }
      ]
    },

    watermill: {
      label: 'CỐI XAY NƯỚC',
      portalUV: { u: 0.32, v: 0.78 },
      spawnUV:  { u: 0.39, v: 0.72 },
      walkZones: [
        { kind: 'isoRect', u: 0.45, v: 0.60, hNE: 0.19, hSE: 0.10 }  // Mossy stone floor beside indoor water channel!
      ],
      npc: {
        u: 0.46, v: 0.63, name: 'Người Giữ Đập Nước',
        lines: [
          'Dòng suối xanh chảy xuyên ngay trong nhà làm quay bánh xe gỗ không ngừng nghỉ.',
          'Nghe tiếng nước róc rách cực dễ chịu — cần chế tạo hay cất đồ cứ dùng góc xưởng nhé.'
        ]
      },
      hotspots: [
        { u: 0.51, v: 0.55, icon: '⚒', accent: '#5ef2ff', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Guồng Xay & Bàn Chế Tạo' },
        { u: 0.39, v: 0.58, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Lưới Cá & Bao Bột' },
        { u: 0.48, v: 0.69, icon: '♨️', accent: '#7ce8ff', interiorAction: 'hotspring', actionLabel: '[F] Dòng Suối Mát (Hồi Thể Lực)' }
      ]
    },

    greenhouse: {
      label: 'NHÀ KÍNH THẢO MỘC RỪNG',
      portalUV: { u: 0.30, v: 0.81 },
      spawnUV:  { u: 0.37, v: 0.75 },
      walkZones: [
        { kind: 'isoRect', u: 0.53, v: 0.61, hNE: 0.27, hSE: 0.06 }  // Narrow straight flagstone aisle between 2 long potting benches!
      ],
      npc: {
        u: 0.54, v: 0.60, name: 'Người Trồng Dương Xỉ',
        lines: [
          'Nhà kính ẩn trong rừng nuôi toàn dương xỉ phát sáng trong lồng thủy tinh.',
          'Bàn ươm dài hai bên chứa đầy thảo dược tươi — bạn có thể thu thập hoặc chế tạo thuốc tại đây.'
        ]
      },
      hotspots: [
        { u: 0.47, v: 0.63, icon: '⚗', accent: '#52ff9a', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Ươm & Chế Tạo Dược' },
        { u: 0.64, v: 0.52, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Lồng Dương Xỉ Quý Hiếm' },
        { u: 0.57, v: 0.62, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Ghi Chép Thực Vật Rừng' }
      ]
    },

    cabin: {
      label: 'NHÀ GỖ DÂN CƯ',
      portalUV: { u: 0.36, v: 0.78 },
      spawnUV:  { u: 0.43, v: 0.72 },
      walkZones: [
        { kind: 'isoRect', u: 0.51, v: 0.67, hNE: 0.16, hSE: 0.12 }  // Small cozy 4:3 log cabin
      ],
      npc: {
        u: 0.49, v: 0.65, name: 'Bác Tiều Phu',
        lines: [
          'Căn nhà gỗ tròn tuy nhỏ nhưng cực ấm cúng nhờ bếp lò góc tường!',
          'Cứ tự nhiên nghỉ ngơi trên giường hoặc cất gọn đồ vào rương nhé.'
        ]
      },
      hotspots: [
        { u: 0.61, v: 0.64, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Gỗ Thông (06:00 / 20:00)' },
        { u: 0.51, v: 0.54, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bếp Lửa & Chế Tạo Nhanh' },
        { u: 0.47, v: 0.75, icon: '📦', accent: '#ffd166', interiorAction: 'stash', actionLabel: '[F] Rương Kho Tiều Phu' }
      ]
    },

    // -----------------------------------------------------------------------
    // B. EMERALD WOODS (5 UNIQUE BUILDINGS)
    // -----------------------------------------------------------------------
    center_woods: {
      label: 'SẢNH TRUNG TÂM RỪNG CỔ',
      portalUV: { u: 0.28, v: 0.80 },
      spawnUV:  { u: 0.35, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.62, ru: 0.28, rv: 0.20 }    // WIDE CIRCULAR living-tree council hall!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.54, ru: 0.08, rv: 0.08 }    // Giant glowing rune tree trunk in center!
      ],
      npc: {
        u: 0.41, v: 0.66, name: 'Trưởng Lão Rừng Ngọc',
        lines: [
          'Đại sảnh tròn này được xây bao quanh chính thân cổ thụ khắc cổ ngữ ngàn năm.',
          'Bạn có thể đi vòng quanh gốc cây thiêng, cất đồ kho hoặc xem tiến độ 6 Mảnh Lõi tại đây.'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.64, icon: '✦', accent: '#52ff9a', interiorAction: 'shard_shelf', actionLabel: '[F] Thân Cổ Thụ Cổ Ngữ & Sổ Tay [J]' },
        { u: 0.32, v: 0.47, icon: '📖', accent: '#7ce8ff', interiorAction: 'lore', actionLabel: '[F] Bàn Cuộn Giấy Rừng Ngọc (Lore)' },
        { u: 0.67, v: 0.48, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tạo Cổ Thụ' },
        { u: 0.71, v: 0.66, icon: '📦', accent: '#ffd166', interiorAction: 'stash', actionLabel: '[F] Rương Kho Rừng Ngọc (24 Ô)' }
      ]
    },

    woods_ancient_treehouse: {
      label: 'THÁP CỔ THỤ XOẮN ỐC',
      portalUV: { u: 0.22, v: 0.80 },
      spawnUV:  { u: 0.31, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.41, v: 0.66, ru: 0.16, rv: 0.12 },   // Left figure-8 hollow trunk lobe
        { kind: 'ellipse', u: 0.66, v: 0.68, ru: 0.16, rv: 0.12 }    // Right figure-8 root-table lobe!
      ],
      npc: {
        u: 0.59, v: 0.67, name: 'Người Gác Cổ Thụ',
        lines: [
          'Bên trong lòng cổ thụ uốn lượn tự nhiên thành 2 gian cực kỳ rộng rãi và mát mẻ.',
          'Chiếc võng treo dưới sàn gỗ cong rất êm — nằm một giấc là tỉnh táo ngay!'
        ]
      },
      hotspots: [
        { u: 0.42, v: 0.58, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Võng Treo Cổ Thụ (06:00 / 20:00)' },
        { u: 0.64, v: 0.57, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Báu Trong Hốc Cây' },
        { u: 0.72, v: 0.72, icon: '📜', accent: '#52ff9a', interiorAction: 'rumor_board', actionLabel: '[F] Bàn Rễ Cây & Tin Đồn Rừng Sâu' }
      ]
    },

    woods_glow_shroom_house: {
      label: 'NHÀ NẤM PHÁT QUANG',
      portalUV: { u: 0.34, v: 0.81 },
      spawnUV:  { u: 0.41, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.51, v: 0.67, ru: 0.19, rv: 0.14 }    // CIRCULAR mossy mushroom-dome floor!
      ],
      npc: {
        u: 0.46, v: 0.60, name: 'Giả Kim Sư Bào Tử',
        lines: [
          'Tán nấm tím phía trên phát ra ánh sáng xanh dịu cả ngày lẫn đêm không cần đèn!',
          'Ghé bàn pha chế bên trái để mua bán lọ thuốc độc đáo hoặc chế tạo đồ rừng sâu.'
        ]
      },
      hotspots: [
        { u: 0.42, v: 0.59, icon: '⚗', accent: '#5ef2ff', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Pha Chế Bào Tử' },
        { u: 0.58, v: 0.55, icon: '🛒', accent: '#c77dff', interiorAction: 'shop', actionLabel: '[F] Kệ Lọ Bào Tử (Mua / Bán)' },
        { u: 0.62, v: 0.68, icon: '🛏', accent: '#52ff9a', interiorAction: 'sleep', actionLabel: '[F] Giường Rêu Êm Ái' }
      ]
    },

    woods_ranger_watchtower: {
      label: 'ĐÀI CANH RỪNG NGỌC',
      portalUV: { u: 0.31, v: 0.82 },
      spawnUV:  { u: 0.38, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.63, ru: 0.21, rv: 0.17 }    // 6-SIDED HEXAGONAL log tower floor!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.63, ru: 0.06, rv: 0.05 }    // Round scouting map table
      ],
      npc: {
        u: 0.43, v: 0.58, name: 'Kiểm Lâm Trưởng',
        lines: [
          'Tháp gỗ 6 cạnh phủ dây leo này là tiền đồn theo dõi toàn bộ đàn quái trong Emerald Woods.',
          'Xem bản đồ trinh sát ở giữa hoặc nhận hợp đồng săn quái rừng kiếm thưởng lớn!'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.68, icon: '📜', accent: '#52ff9a', interiorAction: 'side_quest', actionLabel: '[F] Bản Đồ Trinh Sát & Hợp Đồng' },
        { u: 0.62, v: 0.57, icon: '🔥', accent: '#ff9248', interiorAction: 'hotspring', actionLabel: '[F] Chậu Lửa Sưởi Ấm (Hồi 100%)' },
        { u: 0.39, v: 0.52, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Giá Cung Tên & Rương Kiểm Lâm' }
      ]
    },

    woods_waterwheel_mill: {
      label: 'XƯỞNG CƯA GUỒNG NƯỚC',
      portalUV: { u: 0.29, v: 0.79 },
      spawnUV:  { u: 0.36, v: 0.73 },
      walkZones: [
        { kind: 'isoRect', u: 0.54, v: 0.63, hNE: 0.25, hSE: 0.13 }  // Long 2:1 sawmill workshop floor
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.53, v: 0.57, hNE: 0.08, hSE: 0.04 }  // Circular steel saw bench
      ],
      npc: {
        u: 0.62, v: 0.62, name: 'Thợ Xẻ Gỗ Rừng Ngọc',
        lines: [
          'Máng nước trên cao dẫn thẳng vào bánh xe gỗ chạy máy cưa đĩa thép sắc lẹm!',
          'Đem gỗ rừng ngọc & quặng lại bàn cưa để chế tạo hoặc cường hóa vũ khí ngay.'
        ]
      },
      hotspots: [
        { u: 0.54, v: 0.62, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Cưa Đĩa & Chế Tạo' },
        { u: 0.66, v: 0.52, icon: '🔥', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Mài Lưỡi & Cường Hóa Trang Bị' },
        { u: 0.69, v: 0.64, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Chồng Ván Gỗ Quý' }
      ]
    },

    // -----------------------------------------------------------------------
    // C. SUNKEN PYRAMID (6 UNIQUE BUILDINGS)
    // -----------------------------------------------------------------------
    center_desert: {
      label: 'SẢNH THƯƠNG HỘI SA MẠC',
      portalUV: { u: 0.31, v: 0.79 },
      spawnUV:  { u: 0.38, v: 0.72 },
      walkZones: [
        { kind: 'isoRect', u: 0.51, v: 0.61, hNE: 0.25, hSE: 0.15 }  // Wide 2:1 turquoise mosaic council hall
      ],
      excludeZones: [
        { kind: 'isoRect', u: 0.50, v: 0.55, hNE: 0.08, hSE: 0.04 }, // Curved council table
        { kind: 'isoRect', u: 0.61, v: 0.72, hNE: 0.07, hSE: 0.04 }  // Indoor lotus water pool!
      ],
      npc: {
        u: 0.45, v: 0.61, name: 'Đại Thương Gia Sa Mạc',
        lines: [
          'Sảnh Thương Hội được lát gạch xanh ngọc và đào hồ sen ngay trong nhà để xua tan cái nắng sa mạc.',
          'Bạn có thể cất kho báu vào Rương Kho 24 Ô hoặc xem tiến độ chinh phục Kim Tự Tháp tại đây.'
        ]
      },
      hotspots: [
        { u: 0.53, v: 0.61, icon: '✦', accent: '#ffd166', interiorAction: 'shard_shelf', actionLabel: '[F] Bàn Thương Hội & Sổ Tay [J]' },
        { u: 0.65, v: 0.53, icon: '🛒', accent: '#5ef2ff', interiorAction: 'shop', actionLabel: '[F] Giao Dịch Vật Tư Sa Mạc' },
        { u: 0.43, v: 0.74, icon: '📦', accent: '#ffe082', interiorAction: 'stash', actionLabel: '[F] Rương Kho Thương Hội (24 Ô)' },
        { u: 0.56, v: 0.70, icon: '♨️', accent: '#52ff9a', interiorAction: 'hotspring', actionLabel: '[F] Hồ Sen Giải Nhiệt (Hồi 100%)' }
      ]
    },

    desert_spice_bazaar: {
      label: 'CHỢ HƯƠNG LIỆU HOÀNG GIA',
      portalUV: { u: 0.30, v: 0.81 },
      spawnUV:  { u: 0.38, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.64, ru: 0.22, rv: 0.16 }    // OPEN OCTAGONAL striped bazaar tent!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.52, v: 0.60, ru: 0.06, rv: 0.04 }    // Central brass spice scales table
      ],
      npc: {
        u: 0.45, v: 0.62, name: 'Chủ Sạp Hương Liệu',
        lines: [
          'Lều vải 8 góc đón gió sa mạc thơm nức mùi nghệ tây, quế và lụa tơ tằm Ba Tư!',
          'Ghé bàn cân đồng ở giữa để mua sắm vật tư hoặc đổi bán chiến lợi phẩm lấy Gold.'
        ]
      },
      hotspots: [
        { u: 0.51, v: 0.65, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Hương Liệu & Lụa (Mua / Bán)' },
        { u: 0.63, v: 0.70, icon: '◆', accent: '#ff9248', interiorAction: 'chest', actionLabel: '[F] Rương Gia Vị Hoàng Gia' },
        { u: 0.37, v: 0.63, icon: '📜', accent: '#5ce69d', interiorAction: 'rumor_board', actionLabel: '[F] Tin Đồn Thương Đoàn Sa Mạc' }
      ]
    },

    desert_windcatcher_villa: {
      label: 'BIỆT THỰ THÁP GIÓ',
      portalUV: { u: 0.36, v: 0.76 },
      spawnUV:  { u: 0.42, v: 0.72 },
      walkZones: [
        { kind: 'isoRect', u: 0.50, v: 0.62, hNE: 0.20, hSE: 0.16 }  // U-shaped courtyard around star fountain!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.61, ru: 0.08, rv: 0.07 }    // Sunken star-shaped turquoise fountain!
      ],
      npc: {
        u: 0.44, v: 0.51, name: 'Quản Gia Dinh Thự',
        lines: [
          'Ba tháp đón gió ở ba góc dẫn luồng khí mát rượi thẳng xuống sân đài phun nước hình sao!',
          'Quý khách cứ tự nhiên nghỉ ngơi trên đệm lụa hoặc giải nhiệt bên đài nước.'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.70, icon: '♨️', accent: '#5ef2ff', interiorAction: 'hotspring', actionLabel: '[F] Đài Phun Nước Sao (Hồi 100%)' },
        { u: 0.60, v: 0.53, icon: '🛏', accent: '#ffd166', interiorAction: 'sleep', actionLabel: '[F] Đệm Lụa Nghỉ Ngơi (06:00 / 20:00)' },
        { u: 0.42, v: 0.75, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Bàn Trà & Hợp Đồng Ốc Đảo' }
      ]
    },

    desert_scarab_vault: {
      label: 'KHO BÁU BỌ HUNG CỔ',
      portalUV: { u: 0.30, v: 0.81 },
      spawnUV:  { u: 0.37, v: 0.74 },
      walkZones: [
        { kind: 'ellipse', u: 0.51, v: 0.63, ru: 0.21, rv: 0.16 }    // STRICTLY 8-SIDED OCTAGONAL gold vault!
      ],
      npc: {
        u: 0.46, v: 0.53, name: 'Thủ Khố Anubis',
        lines: [
          'Ngân khố bát giác linh thiêng dưới đôi mắt của hai tượng thần Anubis hắc diện thạch.',
          'Đừng ngại mở rương báu giữa điện hoặc cất đồ quý vào Rương Kho Hoàng Gia!'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.48, icon: '◆', accent: '#ffd166', interiorAction: 'chest', actionLabel: '[F] Rương Vàng Bọ Hung Hoàng Kim' },
        { u: 0.37, v: 0.55, icon: '📦', accent: '#ffe082', interiorAction: 'stash', actionLabel: '[F] Ngân Khố Cất Đồ (24 Ô)' },
        { u: 0.64, v: 0.55, icon: '🔥', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Bệ Vàng Cường Hóa Trang Bị' }
      ]
    },

    desert_astrolabe_dome: {
      label: 'ĐÀI THIÊN VĂN HOÀNG KIM',
      portalUV: { u: 0.31, v: 0.80 },
      spawnUV:  { u: 0.38, v: 0.73 },
      walkZones: [
        { kind: 'ellipse', u: 0.50, v: 0.65, ru: 0.20, rv: 0.16 }    // STRICTLY CIRCULAR zodiac dome floor!
      ],
      excludeZones: [
        { kind: 'ellipse', u: 0.50, v: 0.61, ru: 0.08, rv: 0.07 }    // Giant spinning brass celestial orrery!
      ],
      npc: {
        u: 0.41, v: 0.58, name: 'Chiêm Tinh Sư Mặt Trời',
        lines: [
          'Vòm tròn xanh lam này mô phỏng trọn vẹn 12 chòm sao và quỹ đạo Thiên Cầu Đồng.',
          'Đi vòng quanh cỗ máy thiên cầu để đọc cổ thư nhật thực hoặc điều chỉnh thời gian ngày đêm!'
        ]
      },
      hotspots: [
        { u: 0.50, v: 0.74, icon: '✦', accent: '#ffd166', interiorAction: 'shard_shelf', actionLabel: '[F] Thiên Cầu Đồng & Sổ Tay [J]' },
        { u: 0.39, v: 0.55, icon: '📖', accent: '#5ef2ff', interiorAction: 'lore', actionLabel: '[F] Bàn Tinh Đồ Nhật Thực (Lore)' },
        { u: 0.62, v: 0.73, icon: '⏳', accent: '#ffe082', interiorAction: 'sleep', actionLabel: '[F] Điều Chỉnh Nhật Thực (06:00 / 20:00)' }
      ]
    },

    desertTemple: {
      label: 'ĐỀN GƯƠNG ĐÔNG BẮC',
      portalUV: { u: 0.28, v: 0.80 },
      spawnUV:  { u: 0.35, v: 0.74 },
      walkZones: [
        { kind: 'isoRect', u: 0.52, v: 0.58, hNE: 0.31, hSE: 0.09 }  // Long 2:1 colonnade mirror hall!
      ],
      npc: {
        u: 0.63, v: 0.51, name: 'Tế Tự Gương Mặt Trời',
        lines: [
          'Hàng cột gương vàng dọc hai tường hội tụ ánh mặt trời thẳng vào viên pha lê trên bệ thờ!',
          'Chạm vào tinh thể ánh sáng ở cuối điện để hồi đầy sinh lực và mở khóa cổ ngữ sa mạc.'
        ]
      },
      hotspots: [
        { u: 0.68, v: 0.45, icon: '✦', accent: '#ffd166', interiorAction: 'hotspring', actionLabel: '[F] Pha Lê Mặt Trời (Hồi 100% HP/STA)' },
        { u: 0.52, v: 0.58, icon: '📖', accent: '#5ef2ff', interiorAction: 'lore', actionLabel: '[F] Giải Mã Cổ Ngữ Hành Lang (Lore)' },
        { u: 0.42, v: 0.68, icon: '◆', accent: '#ffe082', interiorAction: 'chest', actionLabel: '[F] Rương Cổ Vật Đền Gương' }
      ]
    },

    // -----------------------------------------------------------------------
    // D. LEGACY FALLBACKS (for sealed future biomes Frost / Foundry / Cyber)
    // -----------------------------------------------------------------------
    cottage: {
      label: 'COTTAGE',
      portalUV: { u: 0.17, v: 0.77 }, spawnUV: { u: 0.23, v: 0.72 },
      walkZones: [{ u: 0.48, v: 0.58, ha: 0.25, hb: 0.15, ang: 0.46 }],
      npc: { u: 0.42, v: 0.56, name: 'Cư Dân Làng', lines: ['Mời vào nhà nghỉ chân bên bếp lửa ấm áp!'] },
      hotspots: [
        { u: 0.74, v: 0.48, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Ngủ' },
        { u: 0.54, v: 0.46, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tạo' }
      ]
    },
    barn: {
      label: 'BARN',
      portalUV: { u: 0.25, v: 0.76 }, spawnUV: { u: 0.34, v: 0.70 },
      walkZones: [{ u: 0.48, v: 0.58, ha: 0.26, hb: 0.11, ang: 0.46 }],
      npc: { u: 0.54, v: 0.54, name: 'Nông Dân', lines: ['Kho thóc luôn rộng mở chào đón bạn!'] },
      hotspots: [{ u: 0.68, v: 0.50, icon: '⚒', accent: '#f2cc8f', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Dụng Cụ' }]
    },
    blacksmith: {
      label: 'BLACKSMITH FORGE',
      portalUV: { u: 0.23, v: 0.60 }, spawnUV: { u: 0.31, v: 0.63 },
      walkZones: [{ u: 0.52, v: 0.60, ha: 0.25, hb: 0.15, ang: 0.46 }],
      npc: { u: 0.44, v: 0.57, name: 'Thợ Rèn', lines: ['Lại gần Đe Sắt bấm [F] để cường hóa trang bị!'] },
      hotspots: [
        { u: 0.51, v: 0.54, icon: '⚒', accent: '#ff9248', interiorAction: 'forge_upgrade', actionLabel: '[F] Đe Rèn Cường Hóa' },
        { u: 0.70, v: 0.56, icon: '⚔', accent: '#ffd166', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tạo Vũ Khí' }
      ]
    },
    tavern: {
      label: 'TAVERN & INN',
      portalUV: { u: 0.20, v: 0.82 }, spawnUV: { u: 0.28, v: 0.73 },
      walkZones: [{ u: 0.47, v: 0.58, ha: 0.24, hb: 0.15, ang: 0.46 }],
      npc: { u: 0.60, v: 0.54, name: 'Chủ Quán Trọ', lines: ['Mời ly mật ong ấm bên lò sưởi!'] },
      hotspots: [
        { u: 0.66, v: 0.52, icon: '🛒', accent: '#5ce69d', interiorAction: 'shop', actionLabel: '[F] Quầy Quán Trọ' },
        { u: 0.36, v: 0.48, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Thuê Phòng Nghỉ' }
      ]
    },
    church: {
      label: 'CHAPEL',
      portalUV: { u: 0.24, v: 0.77 }, spawnUV: { u: 0.36, v: 0.69 },
      walkZones: [{ u: 0.52, v: 0.57, ha: 0.24, hb: 0.10, ang: 0.46 }],
      npc: { u: 0.64, v: 0.47, name: 'Học Giả Giữ Đền', lines: ['Chào mừng đến Thánh Đường Cổ!'] },
      hotspots: [{ u: 0.68, v: 0.43, icon: '✦', accent: '#ffe082', interiorAction: 'shard_shelf', actionLabel: '[F] Bàn Thờ Thiên Cầu' }]
    },
    guildhall: {
      label: 'GUILDHALL',
      portalUV: { u: 0.17, v: 0.78 }, spawnUV: { u: 0.26, v: 0.73 },
      walkZones: [{ u: 0.49, v: 0.58, ha: 0.24, hb: 0.14, ang: 0.46 }],
      npc: { u: 0.34, v: 0.68, name: 'Quản Gia Hội Quán', lines: ['Chào mừng đến Hội Quán Trung Tâm!'] },
      hotspots: [
        { u: 0.50, v: 0.55, icon: '📜', accent: '#5ce69d', interiorAction: 'side_quest', actionLabel: '[F] Bàn Nhiệm Vụ' },
        { u: 0.35, v: 0.66, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Giao Dịch' }
      ]
    },
    woods_cabin: {
      label: 'EMERALD WOODS CABIN',
      portalUV: { u: 0.27, v: 0.71 }, spawnUV: { u: 0.37, v: 0.63 },
      walkZones: [{ u: 0.52, v: 0.60, ha: 0.22, hb: 0.14, ang: 0.46 }],
      npc: { u: 0.55, v: 0.60, name: 'Nhà Thảo Dược Rừng', lines: ['Hương thảo mộc phơi khô dễ chịu quá phải không?'] },
      hotspots: [
        { u: 0.66, v: 0.50, icon: '⚗', accent: '#5ce69d', isCraftBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Giả Kim' },
        { u: 0.40, v: 0.46, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Nghỉ' }
      ]
    },
    desert_bazaar: {
      label: 'DESERT BAZAAR',
      portalUV: { u: 0.22, v: 0.73 }, spawnUV: { u: 0.33, v: 0.66 },
      walkZones: [{ u: 0.48, v: 0.60, ha: 0.24, hb: 0.15, ang: 0.46 }],
      npc: { u: 0.55, v: 0.50, name: 'Thương Nhân Sa Mạc', lines: ['Chào mừng đến Chợ Ốc Đảo!'] },
      hotspots: [
        { u: 0.60, v: 0.48, icon: '🛒', accent: '#ffd166', interiorAction: 'shop', actionLabel: '[F] Quầy Gia Vị' },
        { u: 0.74, v: 0.56, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Rèm Ốc Đảo' }
      ]
    },
    frost_igloo: {
      label: 'FROST IGLOO',
      portalUV: { u: 0.27, v: 0.72 }, spawnUV: { u: 0.37, v: 0.66 },
      walkZones: [{ kind: 'ellipse', u: 0.51, v: 0.57, ru: 0.23, rv: 0.16 }],
      npc: { u: 0.40, v: 0.55, name: 'Trưởng Làng Cực Băng', lines: ['Sưởi ấm bên nồi súp nóng giữa nhà vòm nhé!'] },
      hotspots: [
        { u: 0.48, v: 0.41, icon: '🛏', accent: '#7ce8ff', interiorAction: 'sleep', actionLabel: '[F] Giường Lông Thú' },
        { u: 0.50, v: 0.56, icon: '♨️', accent: '#ff9248', interiorAction: 'hotspring', actionLabel: '[F] Suối Nóng (Hồi 100%)' }
      ]
    },
    cyber_shop: {
      label: 'NEON CYBER SHOP',
      portalUV: { u: 0.18, v: 0.74 }, spawnUV: { u: 0.26, v: 0.68 },
      walkZones: [{ u: 0.48, v: 0.56, ha: 0.24, hb: 0.14, ang: 0.46 }],
      npc: { u: 0.44, v: 0.53, name: 'Kỹ Sư Mạng Neon', lines: ['Chào mừng đến Neon Cyber Hub!'] },
      hotspots: [
        { u: 0.42, v: 0.49, icon: '🛒', accent: '#38f8ff', interiorAction: 'shop', actionLabel: '[F] Quầy Công Nghệ' },
        { u: 0.64, v: 0.36, icon: '💻', accent: '#ff5ee2', interiorAction: 'cyber_terminal', actionLabel: '[F] Terminal AI' }
      ]
    }
  };

  // =========================================================================
  // 1-TO-1 EXACT ARCHITECTURE ROUTING (ALL 32 BUILDINGS -> 32 UNIQUE INTERIORS!)
  // =========================================================================
  function resolveHouseKey(entMeta, rk) {
    const bk = (entMeta && entMeta.buildingKey) ? String(entMeta.buildingKey) : '';
    const grp = (entMeta && (entMeta.interiorGroup || entMeta.poiType)) ? String(entMeta.interiorGroup || entMeta.poiType) : '';

    // 1) Direct 1-to-1 match with our 32 bespoke interior rooms!
    if (bk && ROOMS[bk]) return bk;

    // 2) Aliases for remaining legacy/sealed biome buildings
    if (bk === 'village_bakery') return 'meadow_bakery';
    if (bk === 'village_tavern' || bk === 'inn') return 'meadow_cozy_inn';
    if (bk === 'guildhall' || bk === 'stoneCastle') return 'meadow_guild_lodge';
    if (bk === 'chapel' || bk === 'sanctuary') return 'stone_chapel';
    if (bk === 'stable') return 'horse_stable';
    if (bk === 'farmhouse') return 'thatched_farmhouse';
    if (bk === 'forge') return 'blacksmith_forge';
    if (bk === 'woods_ranger_lodge') return 'woods_ranger_watchtower';
    if (bk === 'woods_mushroom_alchemist') return 'woods_glow_shroom_house';
    if (bk === 'woods_treehouse_inn') return 'woods_ancient_treehouse';
    if (bk === 'desert_spice_house' || bk === 'desert_pottery' || bk === 'tent' || bk === 'marketStall') return 'desert_spice_bazaar';
    if (bk === 'desert_observatory') return 'desert_astrolabe_dome';
    if (bk === 'desert_caravanserai' || bk === 'desert_dome_villa') return 'desert_windcatcher_villa';
    if (bk === 'center_neon' || bk === 'neon_ramen_shop' || bk === 'neon_cyber_clinic' || bk === 'neon_arcade' || bk === 'neon_drone_garage' || bk === 'neon_holo_tower' || bk === 'cyberTower' || bk === 'cyberArcade' || bk === 'cyberPlaza') return 'cyber_shop';
    if (bk === 'center_frost' || bk === 'frost_crystal_workshop' || bk === 'frost_bathhouse' || bk === 'igloo') return 'frost_igloo';
    if (bk === 'frost_arctic_tavern' || bk === 'frost_nordic_hall') return 'tavern';
    if (bk === 'frost_barracks') return 'guildhall';
    if (bk === 'center_foundry') return 'guildhall';
    if (bk === 'foundry_boiler_smelter' || bk === 'foundry_clockwork_armory' || bk === 'foundry_depot' || bk === 'foundry_refinery' || bk === 'foundry_gear_house' || bk === 'steamTower') return 'blacksmith';

    // 3) Biome-specific defaults
    if (rk === 'WOODS') return 'center_woods';
    if (rk === 'PYRAMID') return 'center_desert';
    if (rk === 'FROST') return 'frost_igloo';
    if (rk === 'CYBER') return 'cyber_shop';
    if (rk === 'FOUNDRY') return 'blacksmith';

    // 4) Group fallbacks
    if (grp === 'forge') return 'blacksmith_forge';
    if (grp === 'shop') return 'market_hall';
    if (grp === 'shrine') return 'stone_chapel';
    if (grp === 'lodge') return 'meadow_cozy_inn';
    if (grp === 'farm') return 'farm_barn';
    if (grp === 'civic') return 'center_meadow';
    return 'cabin';
  }

  const _houseImgLru = [];
  const _houseImgPromises = Object.create(null);
  const MAX_CACHED_HOUSE_IMGS = 4;

  function touchLru(key) {
    const idx = _houseImgLru.indexOf(key);
    if (idx !== -1) _houseImgLru.splice(idx, 1);
    _houseImgLru.push(key);
    const hMap = window.GAME_ASSETS && window.GAME_ASSETS.houseInteriors;
    if (!hMap) return;
    while (_houseImgLru.length > MAX_CACHED_HOUSE_IMGS) {
      const oldest = _houseImgLru.shift();
      if (oldest && hMap[oldest] && hMap[oldest]._lazy) delete hMap[oldest];
    }
  }

  function ensureInteriorLoaded(houseKey) {
    if (!houseKey || typeof Image === 'undefined') return Promise.resolve(null);
    window.GAME_ASSETS = window.GAME_ASSETS || {};
    const hMap = window.GAME_ASSETS.houseInteriors || (window.GAME_ASSETS.houseInteriors = {});
    if (hMap[houseKey] && hMap[houseKey].img && hMap[houseKey].img.naturalWidth > 0) {
      touchLru(houseKey);
      return Promise.resolve(hMap[houseKey]);
    }
    if (_houseImgPromises[houseKey]) return _houseImgPromises[houseKey];
    const url = `assets/interiors/house_interior_${houseKey}.png?v=27`;
    const p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const finish = () => {
          const entry = { img, w: img.naturalWidth, h: img.naturalHeight, file: url, _lazy: true };
          hMap[houseKey] = entry;
          touchLru(houseKey);
          delete _houseImgPromises[houseKey];
          resolve(entry);
        };
        if (img.decode) img.decode().then(finish).catch(finish);
        else finish();
      };
      img.onerror = () => {
        delete _houseImgPromises[houseKey];
        resolve(hMap.cabin || hMap.cottage || null);
      };
      img.src = url;
    });
    _houseImgPromises[houseKey] = p;
    return p;
  }

  function buildHouseInterior(entMeta, surfaceZone, deps) {
    const { T, REGIONS, CHUNK_SIZE = 16 } = deps;
    const rk = (surfaceZone && (surfaceZone.regionKey || surfaceZone.key)) || (entMeta && entMeta.regionKey) || 'MEADOW';
    const houseKey = resolveHouseKey(entMeta, rk);
    const cfg = ROOMS[houseKey] || ROOMS.cabin;
    ensureInteriorLoaded(houseKey);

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
        if (inWalkZones(u, v, cfg.walkZones, cfg.excludeZones)) {
          tiles[idx] = T.STONE_PLAZA;
          flags[idx] = 1;
        } else {
          tiles[idx] = T.VOID;
          flags[idx] = 0;
        }
      }
    }

    const portal = uvToGrid(cfg.portalUV.u, cfg.portalUV.v);
    const spawn = uvToGrid(cfg.spawnUV.u, cfg.spawnUV.v);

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

    // Guarantee a walkable path between portal and spawn
    const steps = 6;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      ensureOpenPad({ gx: Math.round(portal.gx + (spawn.gx - portal.gx) * f), gy: Math.round(portal.gy + (spawn.gy - portal.gy) * f) }, 1);
    }

    const emptySpr = getEmptySprite();
    const hotspots = [];
    for (const hsDef of cfg.hotspots) {
      const pt = uvToGrid(hsDef.u, hsDef.v);
      const gx = Math.max(2, Math.min(N - 3, pt.gx));
      const gy = Math.max(2, Math.min(N - 3, pt.gy));
      ensureOpenPad({ gx, gy }, 1);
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
    const entry = hMap && (hMap[zone.houseKey] || hMap.cabin || hMap.cottage);

    if (!entry) ensureInteriorLoaded(zone.houseKey);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (entry && entry.img && entry.img.naturalWidth > 0) {
      ctx.drawImage(entry.img, DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    if (zone.foundryTint) {
      ctx.fillStyle = 'rgba(255, 104, 40, 0.13)';
      ctx.fillRect(DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    const pulse = 0.55 + 0.45 * Math.sin(now * 0.0045);

    if (Array.isArray(zone.houseHotspots)) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const hs of zone.houseHotspots) {
        const p = gridToWorld(hs.gx, hs.gy);
        const sy = getGroundScreenY(hs.gx, hs.gy, LAND_ELEV, 0);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(p.wx, sy, 18, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 19, 43, 0.42)';
        ctx.fill();
        ctx.strokeStyle = hs.accent || '#f2cc8f';
        ctx.globalAlpha = 0.45 + 0.35 * pulse;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.globalAlpha = 0.92;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = hs.accent || '#fce2a6';
        ctx.fillText(hs.icon || '✦', Math.round(p.wx), Math.round(sy - 1));
        ctx.restore();
      }
    }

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
    ensureInteriorLoaded,
    buildHouseInterior,
    renderBackground
  };
})();
