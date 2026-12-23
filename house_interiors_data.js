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
  const HOUSE_ZOOM = 1.06;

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


  // =========================================================================
  // v29 BAKED 2.5D PERSPECTIVE MASKS (192x108) + FOREGROUND OCCLUDERS + LIGHTS
  // =========================================================================
  const MASK_W = 192;
  const MASK_H = 108;
  const V29_BAKED_25D = {"apothecary_cottage":{"rle":"0,4yk,2,58,6,54,9,51,e,4v,k,4r,m,4o,q,4j,v,4g,y,4c,u,4,4,48,w,4,6,44,y,5,7,3r,4,5,10,1,c,3o,8,1,1h,3m,1s,3k,1n,3p,1r,3l,u,a,n,3l,t,d,m,3j,u,d,p,3,4,34,y,f,o,2,7,30,10,g,n,2,9,2w,e,5,j,g,10,2r,g,9,g,f,13,2o,h,9,g,4,8,3,15,2k,m,6,h,2,9,2,18,2g,p,4,25,2b,r,2,29,29,4,6,5,3,9,2,1v,7,3,2f,3,6,5,3,25,8,7,25,1,6,1,3,b,4,23,4,b,23,2,8,e,4,s,c,1f,20,4,5,1d,d,1f,1y,4,3,1g,a,1i,6,2,1p,2,4,1o,1,1n,2,5,1n,4,2,3l,1l,3c,4,c,1m,3a,6,b,1n,2b,6,q,7,b,1p,1n,5,i,8,l,9,b,1r,1k,6,k,7,k,9,b,1t,r,c,f,6,m,6,j,6,d,1v,p,2,3,7,h,1,r,7,f,3,3,1,c,1x,v,6,1c,4,a,9,c,20,w,4,a,1,2,1,1c,a,b,21,w,4,9,5,1c,9,a,25,u,3,a,4,j,2,s,4,d,28,18,1,i,6,15,2d,p,1,w,a,d,4,3,2,f,2h,1i,e,b,3,j,2k,1f,i,9,4,g,2m,1d,m,6,3,g,2n,s,7,d,q,l,2o,b,5,e,5,c,u,h,2s,8,8,r,y,d,3c,n,12,9,3g,j,16,5,3j,g,1a,1,3o,b,52,8,56,5,25s","occ":[[0.443,0.418,0.524,0.534,0.512],[0.714,0.593,0.803,0.726,0.702],[0.158,0.528,0.253,0.628,0.61],[0.333,0.647,0.401,0.748,0.73],[0.72,0.529,0.82,0.619,0.603],[0.311,0.481,0.365,0.564,0.549]],"lights":[[0.341,0.523,0.133,"warm"],[0.484,0.594,0.065,"warm"],[0.682,0.392,0.065,"warm"],[0.552,0.415,0.065,"warm"],[0.482,0.468,0.13,"bio"]]},"blacksmith_forge":{"rle":"0,540,4,57,7,54,8,52,c,4y,g,4u,k,4b,4,b,o,47,8,7,s,43,c,3,w,41,1d,3z,17,2,6,3x,16,4,7,3v,6,9,r,3,a,3t,4,c,4,4,i,3,c,3r,4,c,5,3,h,4,e,3p,4,e,3,3,j,2,g,3n,4,c,5,3,13,3h,2,1,1,f,6,2,16,3d,7,2,1,8,w,1,3,d,6,39,e,4,14,c,7,35,i,2,16,b,8,31,1s,a,b,2x,1z,3,f,2t,2l,2p,8,9,a,1,2,3,1s,2l,b,a,8,5,1v,2h,f,8,8,3,h,a,18,2d,j,2,t,9,1c,2c,1e,8,w,a,8,2c,1c,8,v,d,8,2c,1b,4,y,e,8,2d,1b,5,2,2,r,g,6,2f,1c,9,5,2,k,f,5,2g,1c,9,3,5,j,h,3,2g,1d,9,3,3,m,30,1c,8,3,2,5,9,b,7,3,2q,1d,6,1,2,6,a,b,7,2,2s,1r,7,d,5,2,2v,2f,2x,2d,2z,2b,31,29,34,26,39,21,3c,1y,3h,1t,3l,1p,3o,1m,3r,1j,3t,1h,3r,12,f,2,3s,f,4,i,4c,c,8,g,4f,5,e,3,4,8,4f,4,g,1,6,7,51,1,5,8,4z,2,3,9,53,8,53,7,57,3,25e","occ":[[0.652,0.534,0.747,0.655,0.633],[0.464,0.503,0.561,0.643,0.617],[0.348,0.394,0.441,0.495,0.477],[0.484,0.75,0.573,0.827,0.813],[0.575,0.46,0.678,0.52,0.509],[0.298,0.522,0.357,0.566,0.559]],"lights":[[0.403,0.446,0.155,"warm"],[0.56,0.258,0.065,"warm"],[0.504,0.566,0.065,"warm"],[0.46,0.261,0.065,"warm"]]},"cabin":{"rle":"0,5fa,2,58,4,4p,3,e,6,4o,7,8,9,4n,9,6,b,4m,9,3,f,1,1,4j,9,1,k,4i,u,4i,v,4h,w,4g,x,4f,2,3,t,4c,3,6,r,4a,6,4,t,46,9,4,u,43,1a,40,1c,3y,1f,3v,1i,3s,i,6,x,3p,c,2,6,5,y,3m,e,3,7,1,9,7,m,3j,f,3,i,7,n,3g,h,3,i,8,n,3d,j,3,j,7,n,3b,1a,5,n,39,1c,5,n,3c,1a,2,p,3b,21,34,3,2,1,1,1m,4,5,2,5,31,1v,3,6,2,6,2y,1y,1,7,2,2,2,2,2x,25,8,3,2u,24,5,8,2t,24,4,8,2w,21,6,7,2y,21,3,8,30,1z,4,7,34,1s,7,7,36,1s,5,7,38,1s,3,7,3a,1q,4,6,3d,1p,3,5,3h,1t,3l,1p,3o,1m,3s,1i,3v,1g,3x,1c,3z,a,1,1,1,j,2,d,3z,b,6,h,2,b,41,9,a,f,3,8,45,5,e,d,2,7,4s,a,3,5,4v,f,4z,b,51,b,52,a,53,1,4,3,1zz","occ":[[0.602,0.537,0.734,0.71,0.677],[0.556,0.494,0.611,0.579,0.563],[0.496,0.424,0.53,0.466,0.458],[0.446,0.489,0.47,0.561,0.548]],"lights":[[0.521,0.521,0.124,"warm"],[0.5,0.709,0.094,"warm"],[0.466,0.816,0.083,"warm"],[0.529,0.609,0.079,"warm"]]},"carpenter_shed":{"rle":"0,4yw,1,59,5,55,9,51,d,4x,h,4t,l,4p,c,5,8,4k,e,4,c,4g,g,4,f,4b,i,4,h,47,l,2,j,44,1a,40,1f,3v,1j,3x,1h,3m,1,a,2,2,1d,3i,2,3,2,3,2,6,1e,3e,3,6,5,6,u,2,4,5,9,3c,4,8,1,1,4,4,13,2,9,3a,1,2,3,a,1a,5,5,3a,4,b,2,1,13,1,5,8,2,8,3,2y,8,9,16,a,2,8,9,2t,b,a,15,9,3,7,c,2q,b,4,3,4,16,6,4,9,e,2k,n,2,9,k,3,3,h,6,1,3,e,2h,q,1,9,h,4,6,g,6,2,2,f,2e,14,d,4,9,f,7,1,2,f,2c,15,d,4,4,o,3,8,5,6,2a,16,c,2,5,13,4,6,28,18,g,16,4,6,25,1d,e,1d,26,1c,1,4,e,19,27,1d,3,3,c,18,29,a,4,z,f,19,2b,a,6,3,6,o,6,1,6,f,3,2,6,2,2,f,2d,c,4,3,8,o,4,1,4,h,g,c,2g,d,1,4,7,r,1,2,3,i,i,8,2k,g,7,e,7,9,3,j,g,7,2o,e,7,c,a,8,3,h,f,8,2s,10,7,q,3,4,6,8,2w,y,4,1,2,q,4,3,3,9,2y,z,2,3,1,p,4,2,4,8,30,1u,2,4,3,6,33,1h,1,1,8,9,3,4,36,1f,c,d,3a,1c,c,c,3e,1b,3,3,5,a,3i,19,4,4,3,8,3m,17,2,5,3,7,3p,1l,3r,v,7,3,2,c,3r,d,1,f,1,2,e,9,3s,d,5,c,g,8,3v,a,9,c,b,1,1,7,3z,6,d,c,8,8,43,2,h,d,2,9,4q,j,4v,f,4z,b,53,7,56,4,25i","occ":[[0.446,0.457,0.597,0.647,0.613],[0.597,0.412,0.747,0.552,0.526],[0.582,0.577,0.688,0.697,0.674],[0.337,0.39,0.471,0.525,0.5],[0.43,0.748,0.523,0.816,0.804],[0.506,0.684,0.575,0.752,0.739]],"lights":[[0.498,0.538,0.19,"warm"],[0.586,0.317,0.19,"warm"],[0.416,0.442,0.124,"warm"],[0.532,0.696,0.116,"warm"]]},"center_desert":{"rle":"0,4z0,2,57,7,54,9,51,4,3,6,4x,5,5,7,4t,7,4,a,4p,8,3,e,4l,a,2,h,4h,c,3,1,2,f,4d,f,5,h,49,i,3,k,44,15,1,1,43,17,1,1,3,3,3v,19,5,5,3r,1d,2,8,3n,1r,3j,1a,3,i,3f,1c,6,h,3a,p,8,j,2,1,4,8,1,8,36,r,7,p,4,4,3,a,32,w,3,r,a,c,2y,z,2,t,5,h,2u,1d,8,c,4,d,2,4,2q,1e,6,g,2,e,3,6,2l,1g,5,v,6,6,2h,1h,7,v,6,6,2f,1i,8,x,1,2,1,6,2d,j,3,z,7,14,2e,m,2,10,5,13,2e,o,2,11,4,r,1,4,3,2,2e,q,1,i,3,h,3,h,6,5,2,2,2i,1a,3,11,7,5,2k,10,2,9,2,13,7,6,2h,12,6,3,4,14,6,7,2c,16,c,18,3,5,2e,k,1,l,5,2,4,19,3,3,2g,i,4,g,8,4,3,18,3,2,2i,i,5,f,8,5,2,1b,2o,f,4,e,9,4,3,19,2s,e,4,e,6,6,2,18,2v,f,2,e,6,1e,2y,e,3,f,5,1a,31,f,2,i,4,17,32,b,2,2,2,j,4,13,36,a,6,n,2,z,3a,7,6,p,1,x,3e,5,4,15,7,b,3h,5,2,16,8,8,3l,3,2,16,7,7,3p,19,6,6,3r,19,5,5,3r,1c,5,2,3r,f,2,a,3,3,2,4,3,9,3z,b,8,6,3,3,3,4,2,a,40,9,a,a,2,5,2,9,43,4,f,8,2,5,2,7,4q,5,3,4,3,5,4u,1,6,3,5,1,53,2,2g9","occ":[[0.373,0.512,0.562,0.702,0.668],[0.398,0.744,0.485,0.857,0.836],[0.557,0.466,0.626,0.58,0.559],[0.277,0.576,0.329,0.737,0.708],[0.508,0.698,0.552,0.79,0.773],[0.611,0.417,0.72,0.514,0.497]],"lights":[[0.478,0.45,0.19,"warm"],[0.491,0.514,0.122,"warm"],[0.453,0.694,0.089,"warm"],[0.452,0.326,0.082,"warm"],[0.655,0.709,0.065,"cool"]]},"center_meadow":{"rle":"0,6wm,4,55,a,4z,f,3f,5,1a,l,3a,a,14,q,38,8,2,4,10,s,36,6,7,4,x,v,33,5,c,3,r,10,2f,1,m,6,d,4,k,16,2b,3,l,a,c,4,8,2,4,1b,28,4,l,d,9,8,1,j,3,10,25,6,e,m,4,r,8,11,21,7,5,1m,e,12,1x,1w,j,12,1u,1u,o,12,1s,j,4,14,p,16,1r,h,9,x,r,18,1q,g,d,t,q,1b,1q,d,i,q,o,1f,1o,f,k,m,n,v,4,i,1o,i,i,k,l,u,9,g,1o,4,3,e,d,m,j,t,f,d,1q,1,7,e,9,p,f,s,i,a,24,e,5,t,b,q,j,a,29,1c,6,q,i,b,2d,1d,1,t,f,b,2f,28,b,e,2d,2c,7,e,2f,2e,2,e,2k,2q,2p,2k,e,3,2e,2,5,z,5,15,d,3,2n,v,b,15,8,4,2p,s,f,15,5,4,2r,p,g,e,4,r,1,4,2s,d,3,8,f,e,a,q,2v,c,5,9,b,e,e,m,2w,d,5,a,8,d,k,h,2y,d,5,b,4,d,q,c,30,e,4,q,u,8,35,c,6,k,10,3,3a,8,a,e,4k,4,d,8,57,3,2qr","occ":[[0.292,0.605,0.408,0.775,0.768],[0.438,0.502,0.628,0.648,0.635],[0.435,0.695,0.555,0.78,0.768],[0.645,0.56,0.79,0.685,0.672],[0.735,0.635,0.855,0.738,0.722],[0.222,0.535,0.352,0.638,0.625],[0.168,0.585,0.265,0.675,0.665]],"lights":[[0.248,0.531,0.156,"warm"],[0.545,0.389,0.065,"warm"],[0.463,0.453,0.065,"warm"],[0.622,0.351,0.065,"warm"],[0.741,0.361,0.19,"cool"],[0.572,0.376,0.085,"cool"],[0.75,0.527,0.08,"cool"]]},"center_woods":{"rle":"0,4ya,r,4e,15,42,1f,3t,1n,3m,1t,3g,20,39,25,35,2a,30,24,5,5,2v,4,9,1t,9,4,2s,5,c,1n,d,5,2o,9,9,1p,2,3,5,9,2k,c,6,1v,4,c,2i,d,3,1z,2,f,2f,d,3,r,4,c,4,17,2c,15,8,a,5,19,2a,12,6,3,1,8,2,2,4,1c,27,13,3,e,3,3,3,1d,25,14,3,e,3,3,4,1d,23,16,2,f,4,1,4,1e,21,1p,8,1f,1z,1f,4,8,8,1e,1z,1c,7,8,9,1e,1x,1c,7,9,a,1e,1v,1d,6,c,8,3,3,18,1v,1v,e,19,1u,1u,d,1b,1u,18,8,e,c,1c,1u,1c,4,f,d,1a,1u,1x,c,19,1u,1h,3,e,b,19,1u,1e,7,d,c,18,1u,1b,a,4,5,5,8,1b,1u,1a,4,4,2,3,8,5,2,2,1,1d,1u,1m,4,3,3,5,1,1g,1w,1j,3,7,4,1j,1x,1g,5,8,4,2,1,18,25,1f,2,e,5,16,27,4,2,1p,5,14,29,3,6,d,4,14,4,14,2f,1,3,e,2,2d,2e,3,1,f,2,2d,2e,j,2,g,3,1q,1,3,2f,10,3,h,7,1,4,w,2k,z,2,j,2,8,2,u,2m,f,4,f,4,s,3,r,2o,f,4,23,2p,2k,9,5,2e,2i,4,3,4,4,2f,2g,8,8,2f,2i,7,6,2j,2g,3,1,2,5,2m,g,6,1t,2,7,2q,d,7,3,2,c,4,f,2,y,2v,a,b,a,8,e,3,a,8,d,2y,7,1,2,a,b,2,1,5,6,b,8,a,9,32,4,f,6,6,d,a,5,8,4,1,7,3n,8,5,b,f,1,3,f,3q,8,2,e,3,2,3,3,3,g,3x,5,2,e,2,o,48,e,2,i,4o,4,2,3,1zx","occ":[[0.404,0.344,0.598,0.594,0.548],[0.683,0.568,0.828,0.77,0.733],[0.172,0.569,0.25,0.746,0.715],[0.487,0.756,0.595,0.862,0.843],[0.456,0.563,0.576,0.665,0.647],[0.314,0.762,0.374,0.838,0.824]],"lights":[[0.398,0.301,0.086,"warm"],[0.616,0.292,0.075,"warm"],[0.578,0.37,0.069,"warm"],[0.246,0.358,0.065,"warm"],[0.5,0.405,0.065,"bio"]]},"desertTemple":{"rle":"0,4za,3,57,7,53,b,4z,f,4v,j,4q,o,4n,r,4j,v,4j,v,4a,1,6,x,46,4,4,10,42,1c,3y,1g,3u,1k,3r,1n,3m,1,6,1l,3i,4,4,1o,3e,20,3a,22,38,24,37,25,34,1,6,1z,34,3,5,1y,34,26,34,26,34,26,34,26,34,26,34,26,34,1s,7,7,34,1t,8,5,34,1v,2,9,34,1m,1,a,3,1,3,2,3a,1i,2,2,1,6,3b,2,6,1j,7,3,2,3,34,6,1,1l,9,2,2,1,34,1t,b,2,34,1v,2,2,1,5,35,1l,2,a,3,6,34,1n,3,g,34,1r,7,8,36,1e,1,b,2,1,a,1,38,1c,4,9,3,2,3k,1a,3,a,2,3,2,2,3h,19,3,a,2,3,3,1,3h,14,1,4,3,3,3,7,3n,13,3,6,b,3,3m,14,1,7,c,1,3p,12,1,5,7,4,3v,z,3,3,3,1,3,5,3x,x,3,3,2,3,3,2,40,v,9,2,48,q,c,2,48,r,b,2,46,a,3,i,3,3,4c,8,6,n,4r,j,4v,f,4z,b,53,7,57,3,25x","occ":[[0.392,0.684,0.52,0.803,0.781],[0.507,0.623,0.583,0.724,0.705],[0.573,0.574,0.63,0.66,0.644],[0.635,0.548,0.682,0.629,0.614],[0.443,0.668,0.477,0.728,0.718]],"lights":[[0.537,0.483,0.19,"warm"],[0.571,0.2,0.065,"warm"],[0.544,0.389,0.065,"warm"],[0.353,0.561,0.065,"warm"]]},"desert_astrolabe_dome":{"rle":"0,596,c,4s,t,4d,14,44,1b,3y,1i,3r,1n,3n,1s,3i,1w,3e,20,3a,24,36,l,2,6,4,c,4,8,h,1,38,n,2,7,3,a,5,8,4,3,a,2,3j,l,4,9,2,b,3,4,3,2,5,3,3g,n,3,9,2,b,3,9,6,3,3e,9,2,c,3,o,2,9,5,4,3b,9,5,c,3,z,4,4,3b,9,4,e,3,y,5,5,37,2,2,6,5,f,4,x,5,6,36,2,1,5,8,a,9,w,5,6,39,3,6,1,5,8,4,2,4,u,7,7,3e,5,2,a,3,2,4,x,4,7,34,2,5,o,2,1b,33,v,3,1b,34,u,2,19,37,u,3,17,37,25,2y,2,7,24,2z,4,5,24,e,1,2j,6,4,24,2y,6,1,1,1,26,9,2,2l,2r,2j,2v,2i,2u,2i,2v,2h,2v,2h,2v,2h,2v,2h,3,5,2n,2h,3,5,26,4,c,2i,3,5,26,5,b,2i,3,5,28,3,b,2j,1,6,29,2,a,2k,2,2,2n,2l,2q,2n,2o,2p,2m,2q,2b,8,1,2t,2a,33,2c,31,1o,5,h,34,1m,5,g,36,1l,5,7,8,1,37,k,7,9,3,5,4,9,3,9,3h,i,6,a,3,5,4,a,2,9,3g,7,4,8,6,3,4,2,i,g,3d,8,9,4,8,2,o,e,3h,4,e,1,8,3,n,b,49,4,n,7,2a6","occ":[[0.232,0.36,0.396,0.578,0.539],[0.435,0.773,0.563,0.857,0.843],[0.387,0.779,0.426,0.849,0.836],[0.247,0.64,0.278,0.714,0.701],[0.681,0.721,0.723,0.791,0.778],[0.576,0.75,0.604,0.819,0.807]],"lights":[[0.575,0.812,0.19,"warm"],[0.306,0.682,0.19,"warm"],[0.473,0.471,0.19,"warm"],[0.424,0.766,0.14,"warm"]]},"desert_scarab_vault":{"rle":"0,53c,1d,3w,1i,3t,1l,3p,1p,3l,1t,3h,1x,3d,c,8,1h,39,e,8,1j,34,h,8,w,8,h,31,i,8,w,8,j,2x,k,8,w,8,l,2t,m,8,w,8,n,2o,o,a,u,a,5,3,g,2k,p,c,q,e,5,3,h,2g,c,c,3,e,p,d,1,6,k,2c,e,3,8,1,3,d,q,k,m,28,g,3,d,c,q,e,2,5,n,25,h,3,f,9,p,d,6,6,m,24,h,5,e,6,r,d,9,2,n,24,h,5,1m,5,d,3,f,25,g,6,1m,6,7,8,e,25,h,6,1p,3,6,5,h,25,j,4,1p,4,6,1,k,25,l,1,1r,1,t,24,38,25,37,25,37,25,37,24,38,24,2i,4,m,25,2g,4,n,25,2g,3,o,25,2h,1,7,3,f,25,2p,4,e,25,2p,4,e,25,9,4,2c,4,e,25,9,5,2b,2,g,25,a,4,2c,1,g,25,37,25,37,25,37,25,37,25,2v,2,a,25,2t,4,a,26,2s,3,9,28,32,2a,30,2c,2y,2f,1v,1,z,2j,1r,2,y,2n,1o,3,w,2r,1m,2,v,2v,1k,1,u,2y,13,1,1,2,7,1,x,30,16,2,5,3,u,36,6,2,t,6,1,4,s,3j,r,a,q,3m,1o,3q,1k,3u,1g,24m","occ":[[0.555,0.315,0.688,0.509,0.474],[0.365,0.316,0.436,0.471,0.443],[0.285,0.401,0.35,0.518,0.497],[0.461,0.79,0.532,0.839,0.83],[0.686,0.481,0.732,0.518,0.511],[0.703,0.583,0.73,0.654,0.64]],"lights":[[0.512,0.565,0.19,"warm"],[0.503,0.238,0.183,"warm"],[0.326,0.432,0.122,"warm"],[0.599,0.37,0.065,"warm"]]},"desert_spice_bazaar":{"rle":"0,5e4,1,13,1,44,1,2,6,t,6,43,1c,3y,1g,3v,1i,3s,1m,3p,1o,3r,9,1,g,2,d,a,8,3o,s,2,e,8,a,3n,r,3,2,1,2,1,7,8,c,3l,r,a,9,5,e,3b,z,a,9,4,h,37,11,a,9,4,7,4,3,1,5,34,17,4,8,5,7,5,2,2,6,32,1h,7,7,5,2,2,9,2y,1j,5,9,3,3,3,a,2h,2,c,1l,4,9,3,3,4,c,2e,3,5,2,2,1q,2,6,5,2,6,b,2e,5,3,1v,4,2,5,1,9,a,2e,24,3,2,4,3,9,9,2e,2a,2,6,3,2,2,9,2d,2j,2,f,2f,2f,3,c,2j,2d,3,d,2i,2v,2h,2v,2h,2t,2j,1h,5,16,2k,5,7,15,8,v,6,5,2h,4,9,14,3,3,2,w,6,5,2h,4,4,6,4,1,2,20,5,6,2e,h,1,1,5,1,8,21,2d,q,5,1,4,1y,2e,r,1,1,1,5,2,1x,2f,y,3,1w,2e,2y,2e,2y,2e,21,4,t,2e,s,4,15,4,t,2e,q,8,13,5,s,2e,s,1,2,3,13,5,r,2f,24,3,o,2h,25,1,4,3,g,2j,y,1,14,4,4,5,b,2n,1y,7,5,5,8,2r,1x,6,6,3,7,2v,1j,3,a,2,a,1,6,2z,1a,3,4,4,9,2,f,31,o,2,4,5,c,a,7,4,d,33,o,3,1,7,f,3,2,2,7,4,b,33,p,7,x,5,9,35,f,1,9,5,z,4,8,39,b,3,9,3,11,3,9,3b,7,5,3,2,4,3,11,3,5,2,2,3d,3,7,2,5,3,1,11,5,2,4,2,3w,13,3,1,7,1,2f7","occ":[[0.648,0.397,0.734,0.538,0.512],[0.588,0.596,0.643,0.817,0.776],[0.383,0.747,0.452,0.828,0.813],[0.22,0.502,0.245,0.61,0.591],[0.359,0.597,0.424,0.654,0.644],[0.508,0.741,0.563,0.794,0.784]],"lights":[[0.267,0.32,0.19,"warm"],[0.401,0.829,0.185,"warm"],[0.346,0.683,0.174,"warm"],[0.623,0.549,0.139,"warm"]]},"desert_windcatcher_villa":{"rle":"0,6l5,1,5b,1,5a,2,5a,3,d,1,4u,5,8,1,2,2,4t,k,4q,o,4m,n,4n,j,a,3,4e,m,7,7,4a,p,6,9,46,18,42,1c,3y,1g,3u,1k,n,1,32,1o,j,5,2y,1,4,1n,f,9,2u,2,6,1o,b,c,2r,1,1,3,5,1g,6,4,8,d,2p,2,3,2,3,1k,3,8,4,e,2m,4,9,1k,3,9,3,e,2l,5,2,3,5,1k,4,o,2l,5,2,4,4,1k,3,p,2l,2p,2n,2n,2q,2k,2s,2i,2t,2h,2v,26,4,5,2x,25,6,2,30,23,2,2,36,27,35,25,37,23,39,21,3d,1x,3h,1b,4,e,3l,k,4,4,b,5,3,e,3p,f,7,4,c,4,3,c,3t,d,5,7,b,h,3w,4,4,f,c,f,48,c,b,f,4c,b,1,1,8,d,4g,e,5,b,4k,d,4,9,4o,m,4s,i,4w,e,50,a,54,6,58,2,1zz","occ":[[0.466,0.338,0.54,0.443,0.423],[0.465,0.719,0.532,0.811,0.795],[0.235,0.56,0.286,0.667,0.648],[0.306,0.529,0.373,0.614,0.599],[0.518,0.458,0.57,0.507,0.498],[0.635,0.546,0.672,0.613,0.6]],"lights":[[0.483,0.505,0.19,"warm"],[0.643,0.712,0.081,"warm"],[0.502,0.677,0.065,"warm"],[0.477,0.566,0.065,"warm"],[0.482,0.639,0.081,"cool"],[0.498,0.559,0.065,"cool"],[0.525,0.634,0.065,"cool"]]},"farm_barn":{"rle":"0,54z,3,57,5,3,1,50,8,3,2,4x,a,2,4,4u,j,4q,n,4n,p,4l,s,4h,w,4e,z,4b,12,47,16,44,h,2,3,9,3,6,2,43,k,2,2,2,1,8,2,49,m,1,7,b,2,43,c,6,6,1,3,f,4,3z,g,6,4,1,2,5,3,8,7,3t,l,2,6,5,6,a,6,3q,v,3,7,b,2,1,3,3o,17,7,2,2,2,3p,1a,7,2,2,2,7,4,3c,1c,6,3,2,2,7,5,38,1e,7,3,2,2,6,7,35,1g,7,3,2,2,6,8,32,1i,7,2,3,2,6,8,30,1k,7,1,4,6,2,7,2y,1n,6,2,4,3,4,6,2y,1o,3,1,2,3,3,3,4,5,2y,1u,3,9,1,5,2x,1x,6,a,2x,1z,6,7,2y,a,2,1q,1,9,2x,b,5,e,5,z,6,9,2x,c,6,e,6,12,2,7,2x,i,2,f,3,14,2,4,2x,l,2,1m,1,3,2x,g,2,5,6,1k,2y,h,3,3,7,1i,2y,h,1,1,2,4,5,1h,2z,j,4,5,3,1g,30,1t,3,2,8,4,31,1u,2,4,8,1,33,1o,3,3,3,3,3c,1n,4,2,5,2,3d,1m,3,2,5,4,3c,1m,3,2,5,3,3d,1s,3k,15,8,h,3k,2,1,2,2,v,9,5,7,3,3t,w,5,8,43,1c,40,e,5,8,3,i,40,d,8,4,6,f,42,a,1,1,2,3,1,1,d,c,42,b,5,6,d,9,45,8,9,5,5,2,5,6,4a,3,e,b,2,6,4v,f,4z,b,53,6,58,3,20h","occ":[[0.59,0.344,0.799,0.576,0.534],[0.53,0.656,0.626,0.743,0.727],[0.325,0.761,0.432,0.833,0.819],[0.342,0.566,0.398,0.675,0.656],[0.419,0.738,0.471,0.777,0.77]],"lights":[[0.673,0.28,0.149,"warm"],[0.429,0.784,0.144,"warm"],[0.586,0.545,0.138,"warm"],[0.76,0.347,0.111,"warm"]]},"greenhouse":{"rle":"0,5vm,5,1,1,51,9,1,2,4s,1,1,i,4r,m,4p,o,4m,r,4j,u,4g,w,4e,z,4b,13,47,16,44,18,42,1c,3y,1e,3w,1g,3u,1j,3r,1l,3p,1n,3n,1o,3m,1o,3l,1p,3l,1q,3k,1p,3l,1p,3l,1p,3l,1p,3l,1p,3l,1p,3l,1p,3l,1p,3s,1i,3v,1f,3l,2,2,4,1,1,1,o,7,j,3k,12,7,h,3l,13,4,i,3l,s,6,r,3l,t,8,o,3j,x,8,m,3k,y,8,k,3l,z,1,5,1,j,3n,1n,3p,1l,3r,1j,3t,1h,3w,1e,40,1a,44,16,48,12,4b,z,4c,9,2,1,5,h,4d,9,4,1,5,e,4h,2,c,1,5,9,4z,1,3,7,52,8,56,5,25v","occ":[[0.414,0.665,0.462,0.724,0.713],[0.321,0.793,0.38,0.849,0.84],[0.483,0.644,0.526,0.684,0.677],[0.315,0.625,0.368,0.662,0.654]],"lights":[[0.434,0.7,0.065,"bio"],[0.437,0.495,0.065,"bio"]]},"horse_stable":{"rle":"0,4zf,5,55,9,51,d,4x,h,4t,l,4o,r,4j,v,4f,z,4b,13,47,17,42,1c,3y,1h,3t,1k,3w,b,d,1,8,m,3y,4,h,2,5,o,3t,6,j,1,2,t,3r,2,n,i,6,2,5,2,40,2,4,2,4,k,6,3,4,3,3v,2,2,3,4,3,1,j,7,4,2,6,3u,7,5,m,7,b,3v,6,7,m,9,7,3w,6,6,s,4,6,3y,5,5,v,1,6,41,4,4,10,34,2,10,14,34,4,10,g,1,l,34,6,r,3,4,g,4,i,34,8,n,1,2,4,4,g,2,1,5,c,34,a,a,2,4,1,5,2,3,s,2,b,33,d,a,8,4,2,2,13,34,f,a,7,5,3,1,11,34,7,6,4,9,7,6,s,8,3,34,a,5,4,8,6,4,v,8,2,33,d,5,4,8,5,5,v,6,2,33,f,5,4,8,5,4,w,39,h,4,5,a,4,1,z,36,k,3,4,b,14,34,6,3,4,2,7,3,5,9,13,33,a,8,7,2,6,1,3,4,12,33,d,6,8,2,6,2,16,33,f,2,2,2,g,1,14,34,h,2,1n,35,1,5,d,5,18,6,3,37,2,4,2,2,b,3,17,3h,4,3,1,2,1k,3i,4,3,1n,3,1,3e,4,3,1p,3g,4,2,1o,3j,1r,3n,1n,3r,1j,3v,1e,40,e,2,u,43,a,7,q,44,a,4,2,4,m,44,a,6,3,4,j,47,7,a,l,4c,3,e,h,4x,d,51,9,55,5,59,1,20s","occ":[[0.734,0.429,0.831,0.505,0.491],[0.323,0.554,0.36,0.661,0.642],[0.247,0.721,0.323,0.814,0.798],[0.248,0.616,0.297,0.703,0.687],[0.169,0.667,0.22,0.744,0.73],[0.631,0.574,0.679,0.631,0.62]],"lights":[[0.527,0.72,0.151,"warm"],[0.398,0.55,0.129,"warm"],[0.53,0.445,0.128,"warm"],[0.423,0.806,0.12,"warm"]]},"market_hall":{"rle":"0,4zy,4,53,a,4x,g,4q,d,4w,g,4u,i,b,1,4g,k,b,2,4d,p,8,3,4a,v,3,4,48,15,45,18,41,1c,3y,1f,3v,1i,3s,1l,3p,1o,3m,3,3,1k,3m,2,5,1j,3h,1,9,w,1,n,3g,2,9,w,2,l,3g,6,4,k,3,c,2,c,3,4,3g,u,4,d,2,b,5,1,3g,u,5,e,2,3,1,6,3l,v,6,e,2,2,3,7,3h,y,6,c,3,2,3,6,3f,12,1,1,3,h,4,3,3f,1q,4,1,3f,1r,3j,1u,3g,1e,3,d,3g,1g,6,8,3g,1j,6,5,3k,1i,2,1,1,4,3f,2,4,1p,3f,4,4,1n,3f,6,4,18,6,6,3g,1l,5,4,3g,1n,3,4,3g,1u,3g,t,3,1,1,w,3f,v,4,w,3f,u,5,w,3f,v,6,u,3f,y,6,r,3f,10,2,2,2,o,3g,13,1,2,2,m,3g,1u,3i,1s,3k,1q,3n,1n,3r,1j,3v,1f,3z,1a,44,16,46,7,1,w,46,7,6,r,49,4,a,n,4r,j,4v,f,4z,b,53,7,57,2,20s","occ":[[0.725,0.306,0.78,0.382,0.367],[0.381,0.634,0.486,0.724,0.708],[0.595,0.458,0.675,0.54,0.525],[0.486,0.438,0.549,0.494,0.485],[0.677,0.443,0.715,0.528,0.512],[0.716,0.485,0.74,0.559,0.546]],"lights":[[0.257,0.577,0.127,"warm"],[0.661,0.506,0.124,"warm"],[0.296,0.645,0.065,"warm"],[0.442,0.523,0.065,"warm"]]},"meadow_apothecary":{"rle":"0,543,1,59,5,55,9,51,e,4w,h,4t,l,4q,o,4l,t,4h,x,4d,12,48,15,45,19,41,2,9,12,3y,2,a,14,48,16,44,1a,3u,1,3,1g,3o,1,3,2,1,1j,3l,3,2,r,c,l,3k,v,b,o,3h,d,3,f,4,2,1,v,3e,f,4,c,3,12,3b,g,4,a,5,14,2t,2,d,i,2,9,8,15,2p,1,c,w,9,17,2l,1,9,1,4,v,9,p,9,1,a,1,2h,3,9,5,5,i,3,5,5,t,k,2,2e,5,b,4,4,i,9,2,2,t,k,2,2c,7,5,1,7,4,2,m,5,11,g,2,2a,9,4,3,2,2,4,r,4,11,f,3,2a,g,2,2,6,q,3,11,e,4,2a,g,2,2,1,3,2,1u,7,5,2,2,2c,g,2,5,3,1v,6,6,2f,g,2,k,4,1q,2g,g,2,k,6,4,2,1g,2j,f,2,k,2,1,4,1,4,1e,2n,d,1,l,1,5,4,1e,2r,2j,2v,2f,2z,2b,32,28,35,25,37,23,39,21,3c,1y,3g,1u,3k,1q,3o,1m,3s,1i,3v,1f,3x,s,6,f,3w,a,5,g,6,d,3y,8,9,f,6,a,42,4,d,d,6,8,4n,c,5,6,4r,b,4,4,4v,9,1,5,4z,b,52,8,56,4,25f","occ":[[0.26,0.323,0.572,0.615,0.562],[0.668,0.508,0.774,0.611,0.593],[0.452,0.418,0.599,0.584,0.554],[0.47,0.744,0.507,0.828,0.813],[0.409,0.603,0.477,0.651,0.642]],"lights":[[0.625,0.624,0.19,"warm"],[0.648,0.401,0.139,"warm"],[0.593,0.512,0.065,"warm"],[0.692,0.48,0.065,"warm"]]},"meadow_bakery":{"rle":"0,59e,5,55,9,51,d,4x,h,4t,l,4p,p,4l,g,5,8,4h,g,8,9,4d,i,7,c,3w,4,9,k,6,f,3s,8,5,p,3,4,2,4,3x,9,2,y,3,2,3y,1a,2,4,3,3,3q,1a,3,1,1,8,3,2,3k,1a,7,d,3i,1f,1,g,3g,6,7,3,3,11,d,1,3e,6,7,4,2,11,c,4,38,2,1,9,4,5,2,14,6,9,34,f,4,4,2,n,3,v,31,f,6,j,5,3,5,w,2w,h,7,i,9,3,3,x,2s,i,8,h,9,3,4,z,2o,j,8,i,3,1,3,4,4,s,2u,l,7,8,2,1,1,7,2,a,1,u,2s,n,6,a,4,5,3,16,2p,p,3,g,8,10,2,4,2t,5,9,8,2,j,2,14,31,1,c,20,3e,21,3d,1z,3a,1,4,3,2,1r,39,5,7,1q,4,2,1,2,2x,a,7,1x,2y,d,7,1s,30,d,3,2,2,1f,8,3,32,d,2,1j,2,4,3,1,34,d,2,17,8,1,1,9,37,a,2,1,2,16,7,1,2,9,38,a,6,13,8,b,3a,a,6,13,3,2,6,6,3c,1p,5,4,3e,1q,4,2,3g,1u,3i,1s,3k,1q,3l,1p,3p,1l,3s,1i,3v,1f,3w,a,2,12,3v,b,6,y,3z,8,9,u,43,2,f,q,4o,m,4s,7,4,7,4w,4,6,4,50,2,6,2,2ao","occ":[[0.217,0.492,0.408,0.722,0.681],[0.691,0.489,0.783,0.617,0.594],[0.363,0.423,0.458,0.565,0.54],[0.443,0.481,0.55,0.571,0.556],[0.587,0.639,0.659,0.712,0.699],[0.519,0.364,0.569,0.42,0.41]],"lights":[[0.49,0.555,0.19,"warm"],[0.662,0.614,0.14,"warm"],[0.377,0.363,0.107,"warm"],[0.644,0.317,0.105,"warm"]]},"meadow_clocktower":{"rle":"0,5pa,4,56,8,52,c,4y,g,4u,k,4q,o,4m,s,4i,w,4e,z,4b,y,4c,11,49,15,45,18,42,1c,5,3,3q,1o,3m,1s,3i,1w,3e,20,3a,24,38,24,38,24,38,9,d,1i,38,9,e,1h,38,8,f,1h,38,7,f,1i,38,7,f,1i,38,6,g,1i,38,6,f,1j,38,6,e,1k,38,6,7,5,3,1j,38,6,6,8,2,1i,38,6,5,1t,38,6,5,1t,38,6,5,1t,38,5,6,1t,38,5,5,1u,38,5,6,1t,38,3,8,1s,3b,5,3,1r,3f,4,2,i,8,a,2,o,3h,2,2,j,8,6,5,n,3j,m,9,5,4,n,3l,n,h,l,3n,n,m,e,3r,l,l,d,3v,l,h,d,3z,l,d,d,43,l,9,d,46,m,5,d,48,9,1,e,1,d,4a,7,5,o,4a,8,8,k,4e,5,b,g,4i,1,f,c,52,8,56,4,25a","occ":[[0.317,0.455,0.421,0.704,0.659],[0.436,0.66,0.585,0.795,0.77],[0.564,0.41,0.635,0.472,0.46]],"lights":[[0.6,0.358,0.19,"warm"],[0.514,0.441,0.088,"warm"],[0.501,0.69,0.065,"warm"],[0.562,0.468,0.065,"warm"]]},"meadow_cozy_inn":{"rle":"0,53s,2,58,4,56,6,7,1,4w,7,3,2,1,5,4s,a,1,b,4o,q,4k,u,4g,y,4c,12,48,16,44,1a,3t,5,2,1e,3p,1p,3n,1r,3l,1t,3j,1v,3h,1x,3f,3,9,1n,38,2,1,4,a,1p,34,9,7,1u,30,d,5,h,8,1,2,14,2w,h,1,k,1,5,4,16,2s,1a,4,18,2o,1c,5,19,2k,1e,5,1b,2g,2s,2i,1x,7,p,2h,1z,7,p,2,3,2a,1z,a,u,5,2,20,22,9,13,1w,24,1,1,7,15,1s,2a,5,17,1o,i,4,1r,3,1a,1k,j,3,6,2,30,1h,k,3,3,7,30,1f,q,2,2,3,o,4,2a,1d,q,1,4,1,o,6,2b,1c,l,1,3,2,3,2,n,6,21,8,4,1c,j,6,2,3,r,2,21,8,6,1c,h,6,z,6,1u,c,2,1e,e,7,10,5,1u,1u,f,1,1f,4,1k,1t,1t,5,10,d,9,7,2,1j,1s,3,12,3,3,9,7,7,4,1i,1y,3,w,2,4,a,5,6,4,1l,1v,6,13,8,6,1,6,1p,1r,a,z,b,a,1t,1n,e,x,c,7,1x,1j,i,v,4,5,4,4,21,1f,m,13,2,4,24,s,6,d,q,15,26,s,6,2,5,4,u,11,28,7,4,g,2,3,9,2,y,n,5,5,26,3,1,6,7,q,14,l,2,6,2a,7,a,o,16,i,3,4,2e,1,g,k,1a,d,7,1,2z,g,1e,b,1,3,35,c,1i,c,38,8,1m,8,3c,4,1q,5,247","occ":[[0.769,0.617,0.894,0.723,0.704],[0.703,0.67,0.801,0.768,0.75],[0.538,0.526,0.588,0.609,0.594],[0.221,0.586,0.283,0.688,0.67],[0.356,0.756,0.426,0.806,0.798],[0.431,0.474,0.497,0.54,0.528]],"lights":[[0.151,0.501,0.156,"warm"],[0.382,0.296,0.148,"warm"],[0.562,0.593,0.138,"warm"],[0.339,0.487,0.132,"warm"]]},"meadow_grand_greenhouse":{"rle":"0,5pb,1,5b,2,53,4,1,5,4v,u,4h,x,4c,12,48,16,44,1c,3y,j,1,u,3w,k,3,v,3s,m,3,x,3o,o,5,x,3k,t,3,y,3g,1y,3d,20,3b,22,39,24,37,11,3,12,35,4,4,t,6,11,33,4,6,s,6,12,31,8,3,21,30,a,7,1v,34,1,3,3,6,1w,33,2,3,5,3,1q,34,2,2,3,1,1z,35,2,3,22,5,2,2y,1,3,w,6,3,5,u,3,3,2y,1,4,u,3,1,3,2,3,2,2,t,2,4,2x,11,2,16,2,4,2x,11,4,14,2,4,2x,11,4,8,2,u,2,4,2x,10,3,a,3,s,3,4,2x,10,5,6,5,s,3,4,2x,11,5,4,5,t,3,4,2x,i,2,j,2,6,1,w,3,4,2x,i,2,1o,2,5,2x,i,2,1p,2,4,2x,i,2,1v,2x,i,2,1v,2x,i,2,1v,2x,i,2,1u,2y,6,1,2,2,7,2,1u,2z,4,6,7,2,1i,3,7,33,2,3,a,2,1g,5,6,31,2,6,1q,6,8,30,4,4,1o,9,6,31,5,3,1n,9,5,35,4,1,1o,6,6,39,t,1,x,5,5,3d,q,5,u,2,6,3h,a,2,c,2,1,2,10,3j,a,2,b,3,2,1,y,3l,a,3,b,3,y,3l,a,4,d,1,k,3,a,3o,7,8,d,5,2,2,8,6,2,2,3,3s,3,c,a,s,1,24t","occ":[[0.327,0.585,0.379,0.812,0.77],[0.682,0.506,0.724,0.677,0.647],[0.457,0.551,0.54,0.66,0.64],[0.617,0.71,0.701,0.805,0.787],[0.269,0.699,0.338,0.782,0.767],[0.277,0.531,0.33,0.604,0.591]],"lights":[[0.392,0.201,0.19,"cool"],[0.498,0.605,0.19,"cool"],[0.639,0.225,0.169,"cool"]]},"meadow_guild_lodge":{"rle":"0,4z8,4,56,8,52,c,4y,g,4u,k,4q,o,4m,t,4g,k,7,7,4c,l,2,1,8,6,48,q,9,7,44,s,a,8,40,t,c,9,3w,w,b,b,3o,3,1,11,6,f,3k,19,4,h,3g,1c,2,k,3e,20,3b,1m,6,b,37,1n,5,f,33,1o,2,9,5,7,2z,14,4,i,2,8,7,6,2x,c,8,n,4,g,2,8,4,1,3,5,2w,e,a,l,4,f,4,6,5,8,2u,g,b,m,2,g,4,6,4,7,2u,i,9,17,3,5,6,4,2u,l,6,i,3,v,7,1,2v,m,5,j,3,w,31,o,3,6,6,8,3,11,2v,y,8,1,3,1,4,10,2v,10,b,14,2v,15,5,1,2,12,2v,17,5,13,2u,1a,2,1,3,10,2u,1g,4,w,2u,1h,4,v,2u,1j,4,t,2u,1n,3,e,6,5,2v,1p,2,e,4,6,2v,24,4,7,2v,26,3,6,2x,2d,2z,2b,33,27,37,23,3b,1z,3e,1w,3h,1s,3k,1q,3m,1o,3p,1l,3t,1h,3x,1d,41,10,4,5,44,z,4,3,46,7,4,o,4,1,47,7,7,n,4c,3,c,l,4t,g,4y,c,52,8,56,4,25v","occ":[[0.622,0.34,0.698,0.439,0.421],[0.473,0.514,0.556,0.642,0.619],[0.432,0.475,0.491,0.553,0.539],[0.739,0.448,0.8,0.545,0.528],[0.7,0.423,0.752,0.527,0.508],[0.543,0.522,0.586,0.57,0.562]],"lights":[[0.462,0.514,0.109,"warm"],[0.555,0.209,0.082,"warm"],[0.373,0.366,0.075,"warm"],[0.305,0.512,0.065,"warm"]]},"meadow_windmill":{"rle":"0,5ed,l,4k,10,48,18,41,1f,3u,12,3,g,3o,15,2,c,4,3,3k,5,5,u,4,c,6,4,3g,7,4,1c,5,6,3c,22,38,26,35,28,32,2b,30,2e,2x,2g,2v,2i,2t,2k,2s,2k,2s,2k,2s,8,4,e,7,1n,2s,7,5,6,1,6,8,t,1,a,1,4,2,c,2s,7,6,4,2,5,3,1,4,u,3,4,7,1,4,b,2s,7,8,3,8,13,3,3,9,c,2s,7,5,6,7,15,3,2,5,1,3,c,2s,3,2,2,6,4,7,16,9,4,1,c,2s,3,b,2,3,1e,3,k,2s,7,c,1e,3,k,2s,c,6,z,5,a,5,j,2s,d,4,z,2,2,2,b,2,l,2s,1a,6,f,4,l,2s,19,2,1,2,g,5,l,2s,1w,1,n,2s,1g,1,3,1,m,2,b,2r,1h,1,2,2,m,2,c,2q,1g,2,2,3,l,2,c,2q,1g,2,2,3,k,3,c,2q,1f,3,3,3,j,3,c,2q,1g,2,3,4,x,2q,1h,1,4,1,z,2q,2m,2q,2m,2r,8,2,21,1,9,2r,8,2,1y,1,2,2,7,2s,8,2,1b,2,k,5,8,2t,7,1,18,5,m,4,7,2u,1e,7,n,3,6,2w,1d,6,l,6,5,2x,1f,3,m,5,4,30,1g,1,n,6,1,32,23,1,4,35,26,37,i,2,1k,3a,f,3,1i,3e,b,5,1f,3i,a,1,1,3,1d,3k,c,3,1a,3j,c,7,17,3n,9,c,z,3u,6,j,n,42,2,20w","occ":[[0.276,0.46,0.441,0.581,0.559],[0.579,0.465,0.684,0.599,0.574],[0.517,0.691,0.573,0.766,0.753],[0.663,0.665,0.702,0.77,0.75],[0.523,0.594,0.572,0.676,0.66],[0.495,0.548,0.562,0.606,0.596]],"lights":[[0.631,0.4,0.131,"warm"],[0.554,0.746,0.112,"warm"],[0.648,0.523,0.109,"warm"],[0.366,0.387,0.108,"warm"]]},"observatory_library":{"rle":"0,4zk,a,4y,i,4r,o,4m,t,4h,w,4e,10,4a,14,47,16,45,18,43,1a,42,1b,40,1d,3y,m,5,1,6,g,3x,n,3,4,6,g,34,4,o,7,3,1,8,4,3,4,7,g,31,8,m,3,1,5,b,b,6,h,2y,c,i,1,1,1,4,4,b,d,3,i,2w,2,3,b,g,1,1,1,3,5,c,c,3,j,2t,3,4,d,d,2,1,1,2,6,d,8,7,i,2s,2,3,i,b,2,3,6,f,6,a,h,2o,1,8,j,8,c,f,6,9,i,2m,3,4,p,6,c,e,6,b,h,2k,6,1,t,4,d,c,7,b,h,2i,14,1,e,b,8,2,2,3,2,2,h,2g,12,5,e,b,8,1,4,1,3,2,h,2m,w,5,h,5,1,1,8,2,4,2,3,2,g,2k,12,2,v,2,4,2,3,1,h,2j,26,2,l,28,3,8,26,2,l,26,6,3,2a,1,m,24,38,29,33,20,4,5,2o,5,9,1z,8,4,2m,3,2,1,7,1z,c,2,2l,4,9,1y,31,5,7,1x,35,3,5,1x,3d,1x,3c,20,1s,5,2,4,17,22,1r,6,1,5,9,7,m,29,1p,2,3,6,9,h,5,2j,1r,8,6,39,1p,7,4,3d,1p,4,5,3f,1v,3h,1t,3j,1r,3l,1p,3p,1l,3t,1h,3x,n,9,h,41,k,a,f,43,k,9,e,45,8,3,c,4,e,45,9,6,q,49,3,c,m,4s,i,4w,e,50,a,54,6,58,2,20m","occ":[[0.674,0.336,0.764,0.551,0.512],[0.594,0.381,0.676,0.526,0.5],[0.49,0.639,0.552,0.715,0.701],[0.28,0.515,0.339,0.575,0.565],[0.349,0.758,0.411,0.811,0.801],[0.758,0.585,0.804,0.642,0.631]],"lights":[[0.32,0.427,0.065,"warm"],[0.459,0.681,0.065,"warm"],[0.678,0.149,0.065,"warm"],[0.724,0.353,0.065,"warm"],[0.632,0.475,0.128,"cool"],[0.287,0.444,0.086,"cool"],[0.599,0.184,0.065,"cool"]]},"stone_chapel":{"rle":"0,5ad,2,4,1,53,4,4,2,50,6,4,3,4x,9,3,3,4v,i,3j,4,10,2,3,l,3h,6,x,t,3e,a,u,8,i,4,3c,e,r,d,8,4,5,2,39,i,m,i,6,6,3b,n,i,y,37,g,6,5,e,11,34,h,4,a,a,j,5,g,31,6,3,7,3,h,5,n,5,2,2,c,2x,7,4,t,1,r,4,1,2,f,2s,9,4,1n,5,g,2p,a,5,1n,2,2,3,f,2o,a,2,1u,3,g,2n,2p,2n,2q,2m,2h,4,6,2l,2g,5,8,2j,2g,6,8,2l,2d,6,8,2l,2d,5,9,2l,2d,5,9,2k,2e,5,9,2j,2g,4,9,2f,2m,2,9,2f,2x,2f,2e,5,e,2f,2e,2,1,2,e,2f,2h,2,e,2f,2x,2f,2x,2f,2v,2h,1r,2,10,2i,1q,6,w,2i,1q,a,s,2i,1q,e,n,2j,1i,5,3,i,2,6,6,4,1,2j,1k,s,1,6,4,2n,g,2,11,x,1,4,1,2o,6,1,8,1,2,2,10,10,1,2,2,2m,6,2,3,1,3,4,z,14,5,2l,4,9,3,1,10,16,3,2n,3,8,12,41,1,5,11,2,1,47,11,4c,x,4f,x,6,2,46,u,9,1,47,8,4,j,5,1,4b,5,9,1,6,6,7,1,4z,5,5,1,51,5,56,7,55,7,57,3,260","occ":[[0.379,0.627,0.706,0.821,0.785],[0.638,0.352,0.779,0.444,0.427],[0.75,0.471,0.78,0.579,0.56],[0.216,0.691,0.27,0.784,0.767],[0.627,0.407,0.715,0.483,0.469],[0.278,0.509,0.305,0.577,0.565]],"lights":[[0.29,0.532,0.065,"warm"],[0.629,0.286,0.065,"warm"],[0.795,0.591,0.065,"warm"],[0.726,0.53,0.065,"warm"],[0.471,0.287,0.065,"cool"],[0.77,0.503,0.065,"cool"]]},"thatched_farmhouse":{"rle":"0,4yx,s,4h,w,4e,y,4a,13,48,15,46,17,43,d,d,k,3k,4,b,h,9,o,3h,8,6,l,7,p,3h,9,4,i,2,1,c,m,3g,9,2,k,g,m,3f,w,e,n,3f,w,c,8,3,3,1,7,3i,w,c,1,1,6,4,1,3,6,3i,s,2,7,a,5,9,5,3i,s,2,8,8,6,7,8,3e,1,1,o,3,2,2,8,1,3,4,5,3,e,3b,s,9,a,2,1,2,2,4,i,2,2,31,o,3,u,3,o,2z,2,3,j,3,1m,2x,4,3,j,2,18,5,a,2v,7,2,j,3,16,3,1,3,a,2r,a,2,k,1,15,3,4,2,c,2n,c,2,1o,3,k,2l,22,4,m,2i,2u,2g,6,1,2p,2f,6,4,2n,2e,8,5,1i,1,3,1,y,2d,c,2,1i,8,v,2c,q,3,13,9,v,2b,t,2,10,6,2,2,w,2a,v,2,17,2,w,29,w,3,1z,2d,h,1,d,4,1y,2f,h,2,b,3,1y,2h,h,3,b,2,t,7,1,7,1,5,i,2k,g,3,b,2,o,1,6,3,4,9,j,2o,a,6,c,2,n,3,f,6,h,2s,7,7,c,2,o,3,d,3,j,2w,6,2,2,2,c,2,o,7,6,4,j,2z,1d,3,2,4,2,5,i,31,1d,3,4,9,7,5,4,33,1z,7,1,35,1z,3f,20,3f,1m,6,3,3i,1l,6,1,3m,1j,1,1,3t,f,1,14,3s,d,3,12,3s,e,3,d,4,k,3s,e,4,f,3,i,3v,b,8,e,2,g,3z,7,c,s,43,3,g,o,4q,k,4u,g,4y,b,53,8,55,5,25g","occ":[[0.534,0.309,0.62,0.453,0.426],[0.502,0.602,0.652,0.696,0.679],[0.334,0.534,0.398,0.67,0.645],[0.629,0.384,0.692,0.47,0.454],[0.575,0.548,0.634,0.602,0.593],[0.716,0.392,0.753,0.464,0.451]],"lights":[[0.5,0.14,0.19,"warm"],[0.432,0.574,0.188,"warm"],[0.321,0.285,0.184,"warm"],[0.483,0.341,0.147,"warm"]]},"watchtower":{"rle":"0,5f7,2,4j,g,9,4,4b,11,47,15,43,1d,3w,1i,3r,1o,3m,1s,3i,1x,3d,t,e,t,3a,u,g,u,37,v,8,1,7,9,2,k,35,x,1,8,4,1,1,7,4,m,31,z,3,5,4,8,7,m,2z,z,5,4,5,1,1,5,9,l,2x,j,c,5,5,4,a,2,b,k,2v,j,d,5,5,4,7,2,c,n,2u,e,7,2,9,6,1,7,7,4,8,q,2s,g,1,2,3,2,9,5,3,6,7,7,3,s,2s,o,9,1n,2s,o,8,1o,2s,o,6,r,6,t,2s,o,5,u,1,1,4,r,2s,p,5,w,3,r,2s,r,2,1r,2s,2k,2s,y,2,4,c,14,2s,i,2,d,3,3,f,12,2s,g,5,d,3,1,j,z,2s,c,8,f,l,o,6,6,2s,c,7,g,l,o,6,6,2s,g,4,e,n,n,6,6,2s,i,1,e,o,o,5,6,2s,x,2,3,2,3,6,3,3,r,3,7,2s,1a,2,4,1,13,2s,2k,2s,2k,2s,2k,2s,2k,2s,2k,2s,2k,2t,2j,2t,2i,2u,2h,2w,2f,2x,2e,2z,2c,31,2a,33,27,36,25,38,22,3b,1z,3g,1u,3j,1q,3n,1m,3q,6,6,17,3o,6,f,z,3u,3,m,n,42,2,20w","occ":[[0.46,0.378,0.625,0.498,0.475],[0.431,0.54,0.561,0.642,0.623],[0.34,0.426,0.434,0.548,0.526],[0.675,0.574,0.707,0.645,0.631],[0.32,0.566,0.369,0.627,0.616]],"lights":[[0.691,0.612,0.097,"warm"],[0.666,0.373,0.065,"cool"],[0.316,0.28,0.065,"cool"]]},"watermill":{"rle":"0,547,4,57,7,53,b,4z,f,4v,j,4r,8,3,c,4n,9,4,d,4k,b,3,g,4g,d,3,j,4b,f,2,l,48,g,2,o,43,j,2,b,7,8,40,w,4,2,2,b,3v,y,4,g,3s,z,6,4,3,3,4,3,3o,10,2,3,3,2,5,2,3,6,3k,12,2,8,9,9,3g,14,3,8,8,c,3b,1,7,n,2,9,6,6,7,d,38,4,6,l,4,d,1,8,1,3,1,g,34,7,4,l,6,18,2z,w,4,2,3,n,6,h,2v,z,3,2,4,n,5,j,2s,18,1,6,5,e,1,n,2o,1h,3,p,8,1,2,5,2l,1i,4,8,3,c,d,5,2i,1m,5,6,3,b,c,7,2h,1p,3,4,4,b,3,1,7,8,2g,1y,1,j,3,8,2g,2l,1,8,2g,2v,2g,2u,2f,2v,2g,2u,2i,1j,7,12,2k,1j,6,11,2o,1l,1,10,2s,2i,2v,2f,2z,2b,33,27,36,24,38,22,3a,20,3c,1y,3g,1u,3k,1q,3o,1m,3s,1i,3v,1f,3x,1d,3x,9,5,z,40,7,7,w,4i,s,4m,o,4q,k,4u,g,4y,c,52,8,56,4,25k","occ":[[0.692,0.519,0.788,0.581,0.569],[0.572,0.378,0.631,0.484,0.465],[0.623,0.42,0.684,0.488,0.475],[0.52,0.327,0.569,0.413,0.397],[0.483,0.457,0.536,0.526,0.514],[0.357,0.461,0.411,0.506,0.498]],"lights":[[0.228,0.504,0.121,"warm"],[0.455,0.309,0.11,"warm"],[0.51,0.296,0.076,"warm"],[0.508,0.511,0.065,"warm"],[0.74,0.531,0.169,"cool"],[0.418,0.834,0.065,"cool"],[0.608,0.66,0.065,"cool"]]},"woods_ancient_treehouse":{"rle":"0,4xv,a,4,4,4r,o,4c,p,3,a,47,r,4,c,44,r,5,a,4,1,2,2,3v,u,2,d,3,1,3,4,3r,1a,3,1,4,5,3n,1c,6,8,3k,1e,4,b,3i,1v,3d,1,8,1r,3m,1q,3d,2,8,1p,3b,5,8,1o,2,1,38,4,2,3,4,1o,2,1,38,a,2,a,4,3,8,1,1,g,2,1,5,b,1,2,g,8,2j,m,4,2,b,g,5,a,3,5,d,d,2c,1,2,m,5,2,b,g,4,b,3,7,6,s,22,p,5,2,d,e,4,a,4,17,20,q,4,6,c,9,6,a,4,18,1z,q,4,2,2,2,e,6,5,c,4,19,1y,q,7,4,n,d,3,1b,1x,r,4,8,k,e,3,19,3,1,1v,3,4,k,3,a,h,g,2,19,5,4,1r,3,4,l,6,7,c,l,3,17,4,6,1w,n,5,11,6,a,3,2,1,12,1r,r,5,12,4,b,7,12,1q,s,5,11,2,f,4,13,1o,u,1,2,3,10,2,1m,1o,u,1,3,2,10,1,1n,1n,v,2,2s,1n,a,4,8,3,6,1,2t,1n,b,4,7,4,30,1l,b,6,7,4,2z,1k,c,7,7,3,1s,a,4,9,k,5,1,1c,h,2,b,1,1r,6,9,5,2,2,k,5,2,1a,2m,6,9,5,3,4,i,5,2,1a,2n,5,6,8,2,5,7,7,5,4,3,17,2r,4,4,9,2,1,b,7,6,3,3,16,h,3,2f,4,3,1,e,6,9,3,2,15,i,5,2g,2,i,7,8,3,1,1b,d,5,33,4,8,2,2,1e,a,4,33,4,9,2,2,1f,a,1,35,3,6,2,2,1,3,1e,3h,2,8,2,4,1f,2k,2,1,3,q,3,8,1k,2l,6,p,4,8,1n,1n,l,c,3,s,1,9,1n,1m,7,2,2,5,8,1e,1s,1i,5,f,1,1h,1x,1d,4,1q,5,3,1y,1a,6,o,6,1,2,t,25,v,a,5,1,3,3,8,3,4,2,7,c,q,25,u,b,e,3,2,c,e,7,m,22,b,4,15,k,e,1,1,3,c,2,4,28,8,6,14,l,9,3,h,2i,4,8,c,4,d,8,1,p,1,c,d,2v,b,9,7,1i,1,34,7,57,2,2br","occ":[[0.291,0.369,0.515,0.571,0.534],[0.621,0.593,0.761,0.671,0.657],[0.443,0.71,0.582,0.791,0.776],[0.784,0.605,0.837,0.73,0.707],[0.516,0.395,0.564,0.558,0.528],[0.183,0.377,0.253,0.446,0.434]],"lights":[[0.691,0.633,0.091,"warm"],[0.696,0.438,0.091,"warm"],[0.422,0.234,0.065,"warm"],[0.527,0.803,0.084,"cool"],[0.884,0.642,0.065,"cool"],[0.123,0.587,0.065,"cool"],[0.187,0.52,0.065,"bio"],[0.229,0.233,0.065,"bio"]]},"woods_glow_shroom_house":{"rle":"0,597,a,4z,f,4w,i,4s,l,4q,n,4o,p,4m,m,3,3,4i,m,7,2,4g,n,8,3,4d,o,6,6,3x,1,1,1,b,p,7,6,9,7,3b,c,6,o,9,8,5,d,36,17,8,7,4,g,36,18,4,a,3,h,36,1m,4,g,36,4,2,1j,1,g,36,4,4,h,6,1c,35,5,3,k,3,1c,34,6,2,4,9,8,3,1c,34,c,8,9,3,1c,34,c,5,2,4,16,2,e,32,d,5,3,3,m,9,8,5,e,32,e,3,s,b,a,3,d,32,18,5,5,3,3,3,3,3,e,30,1a,2,c,8,g,30,c,5,7,d,m,8,h,30,c,6,4,e,l,7,l,2z,b,d,3,2,v,2,n,2u,1,2,d,b,1r,2u,9,i,1s,2t,9,i,5,6,1k,2r,7,6,3,a,5,7,1j,2s,7,3,9,6,5,6,j,5,n,4,4,2r,m,4,9,1,k,3,4,1,f,3,3,4,5,2o,p,2,v,2,6,5,7,6,3,3,7,2m,r,1,v,3,6,4,7,6,3,3,6,2n,1n,4,6,3,5,9,2,3,5,2p,f,5,13,5,5,3,2,7,1,8,5,2p,f,5,17,3,3,9,5,6,7,2n,f,6,1b,9,8,4,6,2u,a,1,2,3,1b,8,9,4,6,2v,9,5,1d,5,2,4,4,3,8,2v,9,4,1e,3,3,7,1,3,e,2r,8,1,1n,9,g,2r,1v,9,g,2t,1u,8,f,2w,1u,7,6,36,1u,5,6,38,1o,1,4,4,7,39,1n,1,4,4,8,38,l,3,u,e,8,39,k,6,p,e,8,3e,j,c,b,8,i,3g,m,6,1,6,6,8,h,3f,10,b,1,2,h,3i,1r,3n,5,3,1d,3t,1,7,13,4d,l,7,1,253","occ":[[0.412,0.519,0.72,0.798,0.747],[0.298,0.506,0.481,0.637,0.613],[0.24,0.63,0.326,0.808,0.775],[0.521,0.349,0.572,0.441,0.424],[0.576,0.477,0.648,0.571,0.554],[0.352,0.469,0.412,0.53,0.519]],"lights":[[0.497,0.191,0.19,"cool"],[0.674,0.274,0.19,"cool"],[0.325,0.278,0.19,"cool"],[0.417,0.66,0.065,"bio"]]},"woods_ranger_watchtower":{"rle":"0,59l,2,5a,3,59,6,49,5,8,1,3,1,f,8,2,5,3z,7,1,f,1,2,5,j,3y,1e,3x,1g,3u,1,8,1d,3l,6,8,1f,3j,6,5,2,2,1g,3e,9,2,1,2,2,3,1g,3d,c,2,2,3,w,2,3,2,e,3a,e,2,2,2,y,6,h,35,g,6,z,4,m,2x,2,9,8,3,1x,2r,5,6,2a,2n,2,1,6,5,2d,2l,9,3,1o,7,l,2f,8,1,2,3,1p,b,b,7,6,2a,8,7,1p,a,c,3,9,2a,9,7,1,1,1m,9,d,4,8,2a,e,5,1m,2,w,29,h,1,1n,2,v,2a,6,2,2u,2a,5,2,2w,28,4,4,2w,29,3,4,12,4,5,b,19,2a,18,7,2,f,16,2a,o,7,d,9,2,b,19,28,o,4,2,3,c,9,2,c,18,29,o,3,3,3,c,8,2,e,15,2a,p,3,h,i,1b,2a,q,5,e,3,3,c,1c,28,t,3,k,8,1,3,1c,29,u,2,j,2,2,2,1h,2a,1e,2,1m,2a,1e,2,1n,28,34,29,s,4,26,2a,r,3,28,2a,s,3,28,28,u,1,29,29,32,2b,2z,1,1,2b,1,4,1p,4,z,2f,1,5,1n,7,v,2h,1,6,1m,3,x,2r,2l,2o,2l,2t,2g,2z,2b,32,20,4,4,34,1z,6,1,33,16,2,x,36,g,2,k,3,1,3,x,37,d,5,j,7,v,3b,a,7,j,1,z,3e,6,b,1h,3g,2,f,h,d,3,5,b,24m","occ":[[0.439,0.523,0.573,0.652,0.628],[0.254,0.414,0.33,0.52,0.5],[0.358,0.35,0.412,0.449,0.432],[0.605,0.452,0.661,0.527,0.514],[0.322,0.552,0.389,0.639,0.623],[0.221,0.715,0.26,0.766,0.756]],"lights":[[0.634,0.469,0.11,"warm"],[0.741,0.386,0.065,"warm"],[0.254,0.382,0.065,"warm"],[0.292,0.413,0.065,"warm"],[0.684,0.291,0.065,"cool"],[0.312,0.292,0.065,"cool"]]},"woods_waterwheel_mill":{"rle":"0,4z3,4,57,7,53,b,4z,f,4v,j,4r,n,4n,8,1,i,4j,a,3,i,4f,d,2,k,4b,f,3,l,47,g,3,o,42,j,1,s,3z,t,6,g,3v,u,7,i,3r,v,6,m,3n,x,5,p,3j,z,3,t,3e,n,2,1b,3a,o,5,1b,36,s,3,x,3i,7,2,3,4,f,3,5,5,l,i,2,2x,9,2,4,3,e,3,7,4,k,h,6,2t,a,3,4,3,d,3,4,2,4,3,h,h,8,2w,2,2,3,4,4,5,9,4,4,2,3,4,f,h,a,30,3,5,3,4,9,b,3,2,g,g,b,2o,1,3,3,6,3,5,3,3,a,c,p,9,b,2o,9,6,3,5,g,d,3,1,l,6,b,2o,b,6,3,5,g,d,3,2,m,2,b,2o,5,4,7,4,2,4,8,2,3,2,7,3,3,2,3,2,x,2o,9,4,5,5,2,2,f,3,9,5,2,2,v,2o,c,3,6,5,i,4,9,4,1,2,u,2o,o,1,m,3,9,7,s,2o,1e,2,c,5,p,2o,1u,5,7,7,9,2o,28,8,6,2o,2a,2,a,2o,2m,2o,2m,2q,2k,2s,2i,2v,2f,2x,2d,2z,15,8,y,31,14,a,v,34,14,a,s,38,17,4,r,3c,1l,3,a,3g,1h,4,9,3k,1a,7,9,3n,r,8,b,4,9,3p,t,8,a,1,9,3q,w,8,g,3q,g,1,j,7,d,3t,d,6,h,5,c,3x,a,9,c,4,e,41,4,f,b,2,d,4o,m,4r,j,4w,e,4z,b,53,7,57,3,20d","occ":[[0.679,0.446,0.804,0.549,0.531],[0.491,0.394,0.603,0.596,0.559],[0.399,0.444,0.47,0.567,0.545],[0.323,0.478,0.401,0.584,0.565],[0.376,0.725,0.458,0.81,0.795],[0.406,0.673,0.465,0.724,0.715]],"lights":[[0.739,0.505,0.19,"warm"],[0.406,0.77,0.161,"warm"],[0.628,0.43,0.123,"warm"],[0.652,0.632,0.118,"warm"],[0.211,0.557,0.065,"cool"],[0.414,0.397,0.065,"cool"],[0.373,0.385,0.065,"cool"]]}};

  const _decodedMaskCache = Object.create(null);
  const _glowSprCache = Object.create(null);
  const _houseImgLru = [];
  const _houseImgPromises = Object.create(null);
  const MAX_CACHED_HOUSE_IMGS = 4;

  function decodeMaskRLE(rle) {
    const out = new Uint8Array(MASK_W * MASK_H);
    if (!rle) return out;
    const parts = rle.split(',');
    if (parts.length < 2) return out;
    let cur = parts[0] === '1' ? 1 : 0;
    let idx = 0;
    for (let i = 1; i < parts.length && idx < out.length; i++) {
      const run = parseInt(parts[i], 36) || 0;
      if (cur === 1) {
        const end = Math.min(out.length, idx + run);
        for (let k = idx; k < end; k++) out[k] = 1;
      }
      idx += run;
      cur = 1 - cur;
    }
    return out;
  }

  function getRoomMask(houseKey) {
    if (_decodedMaskCache[houseKey]) return _decodedMaskCache[houseKey];
    const b = V29_BAKED_25D[houseKey];
    if (!b || !b.rle) return null;
    const m = decodeMaskRLE(b.rle);
    _decodedMaskCache[houseKey] = m;
    return m;
  }

  function sampleMaskUV(mask, u, v) {
    if (!mask) return true;
    const mx = Math.floor(u * MASK_W);
    const my = Math.floor(v * MASK_H);
    if (mx < 0 || my < 0 || mx >= MASK_W || my >= MASK_H) return false;
    return mask[my * MASK_W + mx] === 1;
  }

  // Snap any UV point (NPC / hotspot / spawn / portal) onto nearest walkable floor pixel in the 192x108 mask!
  function snapUVToWalkable(mask, u, v, maxRad = 22) {
    if (!mask) return { u, v };
    if (sampleMaskUV(mask, u, v)) return { u, v };
    const sx = Math.max(0, Math.min(MASK_W - 1, Math.round(u * MASK_W)));
    const sy = Math.max(0, Math.min(MASK_H - 1, Math.round(v * MASK_H)));
    let best = null, bestD2 = 1e9;
    for (let r = 1; r <= maxRad; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = sx + dx, ny = sy + dy;
          if (nx < 0 || ny < 0 || nx >= MASK_W || ny >= MASK_H) continue;
          if (mask[ny * MASK_W + nx] === 1) {
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) { bestD2 = d2; best = { u: (nx + 0.5) / MASK_W, v: (ny + 0.5) / MASK_H }; }
          }
        }
      }
      if (best) return best;
    }
    return { u, v };
  }

  // Pre-baked soft radial glow sprite per light color (ZERO per-frame gradient allocations!)
  function getGlowSprite(kind) {
    if (_glowSprCache[kind]) return _glowSprCache[kind];
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    if (kind === 'cool') {
      gr.addColorStop(0.0, 'rgba(130, 245, 255, 0.52)');
      gr.addColorStop(0.45, 'rgba(72, 210, 255, 0.22)');
      gr.addColorStop(1.0, 'rgba(40, 150, 255, 0.0)');
    } else if (kind === 'bio') {
      gr.addColorStop(0.0, 'rgba(130, 255, 165, 0.48)');
      gr.addColorStop(0.45, 'rgba(65, 220, 120, 0.20)');
      gr.addColorStop(1.0, 'rgba(30, 160, 80, 0.0)');
    } else {
      gr.addColorStop(0.0, 'rgba(255, 210, 115, 0.55)');
      gr.addColorStop(0.42, 'rgba(255, 145, 55, 0.24)');
      gr.addColorStop(1.0, 'rgba(255, 95, 20, 0.0)');
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    _glowSprCache[kind] = c;
    return c;
  }

  // Lazy-load HD WebP (with .png fallback) + decode BEFORE lifting transition curtain + 4-room LRU cache!
  function touchLru(key) {
    const idx = _houseImgLru.indexOf(key);
    if (idx !== -1) _houseImgLru.splice(idx, 1);
    _houseImgLru.push(key);
    const hMap = window.GAME_ASSETS && window.GAME_ASSETS.houseInteriors;
    if (!hMap) return;
    while (_houseImgLru.length > MAX_CACHED_HOUSE_IMGS) {
      const oldest = _houseImgLru.shift();
      if (oldest && hMap[oldest] && hMap[oldest]._lazy) {
        delete hMap[oldest];
      }
    }
  }

  function loadImgUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (img.decode) img.decode().then(() => resolve(img)).catch(() => resolve(img));
        else resolve(img);
      };
      img.onerror = () => reject(new Error('Failed ' + url));
      img.src = url;
    });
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

    const webpUrl = `assets/interiors/house_interior_${houseKey}.webp?v=29`;
    const pngUrl  = `assets/interiors/house_interior_${houseKey}.png?v=27`;
    const p = loadImgUrl(webpUrl)
      .catch(() => loadImgUrl(pngUrl))
      .then((img) => {
        const entry = { img, w: img.naturalWidth, h: img.naturalHeight, file: img.src, _lazy: true };
        hMap[houseKey] = entry;
        touchLru(houseKey);
        delete _houseImgPromises[houseKey];
        return entry;
      })
      .catch(() => {
        delete _houseImgPromises[houseKey];
        return hMap.cabin || hMap.cottage || null;
      });
    _houseImgPromises[houseKey] = p;
    return p;
  }

  // Continuous sub-tile 2.5D Perspective Foot-Anchor Collision!
  // Checks Hero's exact foot ellipse in UV space against the 192x108 baked floor mask (7.5px precision!)
  function canStandAt(zone, fx, fy) {
    if (!zone || !zone.isHouseInterior) return true;
    const mask = zone._walkMask25D;
    if (!mask) return true;
    const uv = gridToUV(fx, fy);
    const rU = 0.0055;
    const rV = 0.0065;
    return sampleMaskUV(mask, uv.u, uv.v)
      && sampleMaskUV(mask, uv.u - rU, uv.v)
      && sampleMaskUV(mask, uv.u + rU, uv.v)
      && sampleMaskUV(mask, uv.u, uv.v - rV)
      && sampleMaskUV(mask, uv.u, uv.v + rV);
  }

  // Build masked offscreen foreground occluder canvases lazily once per house (excludes walkable floor pixels!)
  function ensureOccluderCanvases(zone, img) {
    if (!zone || !img || !zone._occluders25D || zone._occBakedImg === img) return;
    zone._occBakedImg = img;
    const mask = zone._walkMask25D;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;

    for (let i = 0; i < zone._occluders25D.length; i++) {
      const o = zone._occluders25D[i];
      const sx = Math.max(0, Math.floor(o.u0 * iw));
      const sy = Math.max(0, Math.floor(o.v0 * ih));
      const sw = Math.max(2, Math.min(iw - sx, Math.ceil((o.u1 - o.u0) * iw)));
      const sh = Math.max(2, Math.min(ih - sy, Math.ceil((o.v1 - o.v0) * ih)));
      // Keep compact offscreen slice (max 320px wide) so baking takes <0.5ms!
      const sc = Math.min(1, 320 / Math.max(sw, sh));
      const cw = Math.max(2, Math.round(sw * sc));
      const ch = Math.max(2, Math.round(sh * sc));
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);

      // Erase any walkable-floor pixels that sit BELOW the occluder's baseV so floor never paints over Hero!
      if (mask) {
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = '#000';
        const stepX = Math.max(1, Math.floor(cw / 40));
        const stepY = Math.max(1, Math.floor(ch / 30));
        for (let py = 0; py < ch; py += stepY) {
          const v = o.v0 + ((py + stepY * 0.5) / ch) * (o.v1 - o.v0);
          if (v < o.baseV - 0.085) continue;
          for (let px = 0; px < cw; px += stepX) {
            const u = o.u0 + ((px + stepX * 0.5) / cw) * (o.u1 - o.u0);
            if (sampleMaskUV(mask, u, v)) {
              g.fillRect(px, py, stepX + 1, stepY + 1);
            }
          }
        }
      }
      o._canvas = c;
    }
  }

  // Collect True 2.5D Foreground Occluders into ISO_playground's depth-sorted drawList!
  // Only draws occluders whose screen bounding box actually overlaps Hero or an NPC -> ultra-fast!
  function collectForegroundOccluders(drawList, ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV) {
    if (!zone || !zone.isHouseInterior || !zone._occluders25D || !zone._occluders25D.length) return;
    const hMap = window.GAME_ASSETS && window.GAME_ASSETS.houseInteriors;
    const entry = hMap && (hMap[zone.houseKey] || hMap.cabin || hMap.cottage);
    if (!entry || !entry.img) return;
    ensureOccluderCanvases(zone, entry.img);

    // Gather actor screen bounding boxes (Hero + NPCs) to skip non-overlapping occluders
    const actors = [];
    if (hero) {
      const hw = gridToWorld(hero.gx, hero.gy);
      const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, 0);
      actors.push({ x0: hw.wx - 34, y0: hy - 82, x1: hw.wx + 34, y1: hy + 8 });
    }
    if (zone.npcs) {
      for (const npc of zone.npcs) {
        const nw = gridToWorld(npc.gx, npc.gy);
        const ny = getGroundScreenY(npc.gx, npc.gy, LAND_ELEV, 0);
        actors.push({ x0: nw.wx - 30, y0: ny - 74, x1: nw.wx + 30, y1: ny + 8 });
      }
    }

    for (let i = 0; i < zone._occluders25D.length; i++) {
      const o = zone._occluders25D[i];
      if (!o._canvas) continue;
      const dx = DRAW_X + o.u0 * DRAW_W;
      const dy = DRAW_Y + o.v0 * DRAW_H;
      const dw = (o.u1 - o.u0) * DRAW_W;
      const dh = (o.v1 - o.v0) * DRAW_H;

      let overlaps = false;
      for (let a = 0; a < actors.length; a++) {
        const ac = actors[a];
        if (ac.x1 >= dx && ac.x0 <= dx + dw && ac.y1 >= dy && ac.y0 <= dy + dh) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) continue;

      // Exact depth matching Hero's drawList depth: Hero groundY = (gx+gy)*8 - 5, Hero depth = (gx+gy)*8 + 2 = groundY + 7!
      const baseScreenY = DRAW_Y + o.baseV * DRAW_H;
      drawList.push({
        depth: baseScreenY + 7.2,
        draw: () => {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(o._canvas, dx, dy, dw, dh);
          ctx.restore();
        }
      });
    }
  }

  function buildHouseInterior(entMeta, surfaceZone, deps) {
    const { T, REGIONS, CHUNK_SIZE = 16 } = deps;
    const rk = (surfaceZone && (surfaceZone.regionKey || surfaceZone.key)) || (entMeta && entMeta.regionKey) || 'MEADOW';
    const houseKey = resolveHouseKey(entMeta, rk);
    const cfg = ROOMS[houseKey] || ROOMS.cabin;
    const baked = V29_BAKED_25D[houseKey] || null;
    const walkMask25D = getRoomMask(houseKey);

    // Kick off lazy HD WebP load immediately if not yet cached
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
        const ok = walkMask25D ? sampleMaskUV(walkMask25D, u, v) : inWalkZones(u, v, cfg.walkZones, cfg.excludeZones);
        if (ok) {
          tiles[idx] = T.STONE_PLAZA;
          flags[idx] = 1;
        } else {
          tiles[idx] = T.VOID;
          flags[idx] = 0;
        }
      }
    }

    const pUV = snapUVToWalkable(walkMask25D, cfg.portalUV.u, cfg.portalUV.v, 16);
    const sUV = snapUVToWalkable(walkMask25D, cfg.spawnUV.u, cfg.spawnUV.v, 16);
    const portal = uvToGrid(pUV.u, pUV.v);
    const spawn = uvToGrid(sUV.u, sUV.v);

    const ensureOpenPad = (pt, rad = 1) => {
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
    ensureOpenPad(portal, 1);
    ensureOpenPad(spawn, 1);

    const emptySpr = getEmptySprite();
    const hotspots = [];
    for (const hsDef of cfg.hotspots) {
      // Keep visual icon near furniture, snap interaction tile onto nearest walkable floor pixel right beside it!
      const snapped = snapUVToWalkable(walkMask25D, hsDef.u, hsDef.v, 18);
      const pt = uvToGrid(snapped.u, snapped.v);
      const gx = Math.max(2, Math.min(N - 3, pt.gx));
      const gy = Math.max(2, Math.min(N - 3, pt.gy));
      ensureOpenPad({ gx, gy }, 1);
      const cx = (gx / CHUNK_SIZE) | 0;
      const cy = (gy / CHUNK_SIZE) | 0;
      const hs = {
        gx, gy,
        u: snapped.u, v: snapped.v,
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

    const npcUV = snapUVToWalkable(walkMask25D, cfg.npc.u, cfg.npc.v, 18);
    const npcPt = uvToGrid(npcUV.u, npcUV.v);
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

    const occluders25D = (baked && Array.isArray(baked.occ))
      ? baked.occ.map(([u0, v0, u1, v1, baseV]) => ({ u0, v0, u1, v1, baseV, _canvas: null }))
      : [];
    const lights25D = (baked && Array.isArray(baked.lights))
      ? baked.lights.map(([u, v, r, kind], idx) => ({ u, v, r, kind, phase: idx * 1.7 }))
      : [];

    // Seed gentle floating ambient dust motes / hearth embers (zero allocation per frame!)
    const motes = [];
    for (let i = 0; i < 16; i++) {
      motes.push({
        u: 0.18 + ((i * 37) % 64) / 100,
        v: 0.25 + ((i * 53) % 52) / 100,
        spd: 0.006 + (i % 5) * 0.0025,
        phase: i * 1.3,
        sz: 1.4 + (i % 3) * 0.6,
        warm: (i % 3 !== 0)
      });
    }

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
      _walkMask25D: walkMask25D,
      _occluders25D: occluders25D,
      _lights25D: lights25D,
      _motes: motes,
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
    ctx.fillStyle = '#16132b';
    ctx.fillRect(DRAW_X - 1600, DRAW_Y - 1200, DRAW_W + 3200, DRAW_H + 2400);

    // HD Anti-Aliased Rendering for 1920x1080 WebP Interior Painting (eliminates all jagged stair-stepping!)
    if (entry && entry.img && entry.img.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(entry.img, DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    if (zone.foundryTint) {
      ctx.fillStyle = 'rgba(255, 104, 40, 0.13)';
      ctx.fillRect(DRAW_X, DRAW_Y, DRAW_W, DRAW_H);
    }

    // Dynamic Interior Ambient Lights (Warm flickering hearth/candles, cool crystal shimmer, bio glow — <0.1ms!)
    if (Array.isArray(zone._lights25D) && zone._lights25D.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < zone._lights25D.length; i++) {
        const lt = zone._lights25D[i];
        const spr = getGlowSprite(lt.kind);
        if (!spr) continue;
        const flick = lt.kind === 'warm'
          ? (0.86 + 0.14 * Math.sin(now * 0.0085 + lt.phase) + 0.06 * Math.sin(now * 0.021 + lt.phase * 2.1))
          : (0.88 + 0.12 * Math.sin(now * 0.0038 + lt.phase));
        const lx = DRAW_X + lt.u * DRAW_W;
        const ly = DRAW_Y + lt.v * DRAW_H;
        const rad = lt.r * DRAW_W * (0.95 + flick * 0.10);
        ctx.globalAlpha = (lt.kind === 'warm' ? 0.50 : 0.44) * flick;
        ctx.drawImage(spr, lx - rad, ly - rad * 0.85, rad * 2, rad * 1.7);
      }
      ctx.restore();
    }

    // Gentle Drifting Sunbeam Dust Motes & Warm Hearth Embers
    if (Array.isArray(zone._motes)) {
      ctx.save();
      for (let i = 0; i < zone._motes.length; i++) {
        const m = zone._motes[i];
        const t = now * 0.001;
        const mu = m.u + Math.sin(t * 0.55 + m.phase) * 0.014;
        const mv = m.v - ((t * m.spd + m.phase * 0.07) % 0.14) + 0.07;
        const mx = DRAW_X + mu * DRAW_W;
        const my = DRAW_Y + mv * DRAW_H;
        const alpha = 0.22 + 0.26 * Math.sin(t * 1.9 + m.phase);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = m.warm ? '#ffe3a3' : '#b8f5ff';
        ctx.fillRect(Math.round(mx), Math.round(my), m.sz, m.sz);
      }
      ctx.restore();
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

  // F3 Debug Overlay inside houses: shows exact 2.5D walkable floor boundary (teal) & foreground occluders (gold)!
  function renderF3HouseDebug(ctx, zone) {
    if (!zone || !zone.isHouseInterior) return;
    const mask = zone._walkMask25D;
    ctx.save();
    if (mask) {
      const cellW = DRAW_W / MASK_W;
      const cellH = DRAW_H / MASK_H;
      ctx.fillStyle = 'rgba(64, 240, 210, 0.16)';
      ctx.strokeStyle = 'rgba(64, 240, 210, 0.72)';
      ctx.lineWidth = 1;
      for (let my = 1; my < MASK_H - 1; my++) {
        const row = my * MASK_W;
        for (let mx = 1; mx < MASK_W - 1; mx++) {
          if (mask[row + mx] !== 1) continue;
          const isEdge = mask[row + mx - 1] === 0 || mask[row + mx + 1] === 0 || mask[row - MASK_W + mx] === 0 || mask[row + MASK_W + mx] === 0;
          if (isEdge) {
            ctx.fillStyle = 'rgba(64, 240, 210, 0.78)';
            ctx.fillRect(DRAW_X + mx * cellW, DRAW_Y + my * cellH, cellW + 0.5, cellH + 0.5);
          } else if (((mx + my) & 3) === 0) {
            ctx.fillStyle = 'rgba(64, 240, 210, 0.14)';
            ctx.fillRect(DRAW_X + mx * cellW, DRAW_Y + my * cellH, cellW, cellH);
          }
        }
      }
    }
    if (Array.isArray(zone._occluders25D)) {
      for (const o of zone._occluders25D) {
        const x = DRAW_X + o.u0 * DRAW_W;
        const y = DRAW_Y + o.v0 * DRAW_H;
        const w = (o.u1 - o.u0) * DRAW_W;
        const h = (o.v1 - o.v0) * DRAW_H;
        const by = DRAW_Y + o.baseV * DRAW_H;
        ctx.strokeStyle = 'rgba(255, 214, 102, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x, y, w, h);
        ctx.strokeStyle = '#ff5964';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + w, by); ctx.stroke();
      }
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
    canStandAt,
    ensureInteriorLoaded,
    collectForegroundOccluders,
    renderF3HouseDebug,
    buildHouseInterior,
    renderBackground
  };
})();
