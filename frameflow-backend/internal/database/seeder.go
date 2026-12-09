package database

import (
	"log"

	"frameflow-backend/internal/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func strPtr(s string) *string { return &s }

func RunSeeder(db *gorm.DB) {
	if db == nil {
		return
	}

	hashedPwd, err := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
	if err != nil {
		log.Printf("gagal hash password seeder: %v", err)
		return
	}

	// 1. 3 Akun Default
	defaultUsers := []models.User{
		{
			FullName:     "Administrator Frameflow",
			Email:        "admin@frameflow.id",
			PasswordHash: string(hashedPwd),
			PhoneNumber:  "6281234567890",
			Address:      strPtr("Studio Pusat Frameflow, Purwokerto"),
			Role:         "admin",
			KTPStatus:    "verified",
		},
		{
			FullName:     "Budi Santoso",
			Email:        "budi@frameflow.id",
			PasswordHash: string(hashedPwd),
			PhoneNumber:  "6281298765432",
			Address:      strPtr("Jl. HR Boenyamin No. 45, Purwokerto"),
			Role:         "customer",
			KTPNumber:    strPtr("3302010101000001"),
			KTPImageURL:  strPtr("https://placehold.co/600x380/png?text=KTP+Budi+Verified"),
			KTPStatus:    "verified",
		},
		{
			FullName:     "Siti Rahmawati",
			Email:        "siti@frameflow.id",
			PasswordHash: string(hashedPwd),
			PhoneNumber:  "6285711223344",
			Address:      strPtr("Jl. Kampus No. 12, Grendeng, Purwokerto"),
			Role:         "customer",
			KTPStatus:    "unverified",
		},
	}

	for _, u := range defaultUsers {
		var existing models.User
		if err := db.Where("email = ?", u.Email).First(&existing).Error; err == gorm.ErrRecordNotFound {
			_ = db.Create(&u).Error
		}
	}

	// 2. 5 Kategori
	categories := []models.Category{
		{Name: "Kamera", Slug: "kamera", Description: strPtr("Body kamera mirrorless dan cinema untuk produksi foto maupun video")},
		{Name: "Lensa", Slug: "lensa", Description: strPtr("Lensa prime dan zoom berbagai mounting profesional")},
		{Name: "Lighting", Slug: "lighting", Description: strPtr("Lampu studio COB LED, softbox, dan aksesoris pencahayaan")},
		{Name: "Audio", Slug: "audio", Description: strPtr("Wireless microphone, shotgun mic, dan field recorder")},
		{Name: "Stabilizer & Tripod", Slug: "stabilizer-tripod", Description: strPtr("Gimbal stabilizer 3-axis dan heavy-duty video tripod")},
	}

	catMap := make(map[string]uint)
	for _, c := range categories {
		var existing models.Category
		if err := db.Where("slug = ?", c.Slug).First(&existing).Error; err == gorm.ErrRecordNotFound {
			_ = db.Create(&c).Error
			catMap[c.Slug] = c.ID
		} else {
			catMap[c.Slug] = existing.ID
		}
	}

	// 3. 8 Produk Sampel Realistis
	products := []models.Product{
		{
			CategoryID:        catMap["kamera"],
			Name:              "Sony Alpha A7 IV Body Only",
			Slug:              "sony-alpha-a7-iv-body-only",
			Brand:             "Sony",
			Description:       "Kamera full-frame hybrid 33MP 4K 60p 10-bit 4:2:2. Termasuk 2 baterai NP-FZ100, charger, strap, dan body cap.",
			Specifications:    map[string]interface{}{"sensor": "33MP Full-Frame Exmor R", "video": "4K 60p 10-bit", "mount": "Sony E-Mount", "weight": "658g"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80"),
			MountType:         "Sony E-Mount",
			IsRentable:        true,
			RentalPricePerDay: 350000,
			IsSellable:        false,
		},
		{
			CategoryID:        catMap["kamera"],
			Name:              "Canon EOS R6 Mark II Body Only",
			Slug:              "canon-eos-r6-mark-ii-body-only",
			Brand:             "Canon",
			Description:       "Kamera mirrorless full-frame 24.2MP Dual Pixel CMOS AF II dengan 4K 60p oversampled. Termasuk 2 baterai LP-E6NH dan charger.",
			Specifications:    map[string]interface{}{"sensor": "24.2MP Full-Frame CMOS", "video": "4K 60p", "mount": "Canon RF", "weight": "670g"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80"),
			MountType:         "Canon RF",
			IsRentable:        true,
			RentalPricePerDay: 375000,
			IsSellable:        false,
		},
		{
			CategoryID:        catMap["lensa"],
			Name:              "Sony FE 24-70mm f/2.8 GM II",
			Slug:              "sony-fe-24-70mm-f28-gm-ii",
			Brand:             "Sony",
			Description:       "Lensa zoom standar G Master bukaan konstan f/2.8 ringan dan tajam untuk liputan dan sinematografi.",
			Specifications:    map[string]interface{}{"focal_length": "24-70mm", "aperture": "f/2.8 - f/22", "filter_thread": "82mm", "mount": "Sony E-Mount"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1617005082133-548c4dd27f35?auto=format&fit=crop&w=800&q=80"),
			MountType:         "Sony E-Mount",
			IsRentable:        true,
			RentalPricePerDay: 250000,
			IsSellable:        false,
		},
		{
			CategoryID:        catMap["lensa"],
			Name:              "Sony FE 50mm f/1.4 GM",
			Slug:              "sony-fe-50mm-f14-gm",
			Brand:             "Sony",
			Description:       "Lensa prime bokeh creamy f/1.4 untuk portrait, wawancara, dan kondisi minim cahaya.",
			Specifications:    map[string]interface{}{"focal_length": "50mm", "aperture": "f/1.4 - f/16", "filter_thread": "67mm", "mount": "Sony E-Mount"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=800&q=80"),
			MountType:         "Sony E-Mount",
			IsRentable:        true,
			RentalPricePerDay: 180000,
			IsSellable:        true,
			SalePrice:         18500000,
			SaleStock:         2,
		},
		{
			CategoryID:        catMap["lensa"],
			Name:              "Canon RF 24-70mm f/2.8L IS USM",
			Slug:              "canon-rf-24-70mm-f28l-is-usm",
			Brand:             "Canon",
			Description:       "Lensa zoom L-Series dengan 5-stop Image Stabilizer dan Nano USM autofocus super senyap.",
			Specifications:    map[string]interface{}{"focal_length": "24-70mm", "aperture": "f/2.8 - f/22", "filter_thread": "82mm", "mount": "Canon RF"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1495707902641-75cac588d2e9?auto=format&fit=crop&w=800&q=80"),
			MountType:         "Canon RF",
			IsRentable:        true,
			RentalPricePerDay: 260000,
			IsSellable:        false,
		},
		{
			CategoryID:        catMap["lighting"],
			Name:              "Godox SL150W III LED Video Light + Softbox",
			Slug:              "godox-sl150w-iii-led-softbox",
			Brand:             "Godox",
			Description:       "Lampu studio 150W Daylight 5600K CRI 96+ lengkap dengan Bowens Mount Octagon Softbox 95cm dan light stand 2.8m.",
			Specifications:    map[string]interface{}{"power": "150W", "color_temp": "5600K ±200K", "cri": "96+", "mount": "Bowens Universal"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1527011046414-4781f1f94f8c?auto=format&fit=crop&w=800&q=80"),
			MountType:         "universal",
			IsRentable:        true,
			RentalPricePerDay: 120000,
			IsSellable:        true,
			SalePrice:         3450000,
			SaleStock:         4,
		},
		{
			CategoryID:        catMap["audio"],
			Name:              "Rode Wireless PRO Dual Channel Mic",
			Slug:              "rode-wireless-pro-dual-mic",
			Brand:             "Rode",
			Description:       "Sistem mikrofon nirkabel 2 transmitter + 1 receiver dengan 32-bit float on-board recording dan 2 Lavalier II.",
			Specifications:    map[string]interface{}{"channels": "Dual Channel", "recording": "32-bit Float Internal", "range": "260m Line of Sight"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80"),
			MountType:         "universal",
			IsRentable:        true,
			RentalPricePerDay: 150000,
			IsSellable:        true,
			SalePrice:         5800000,
			SaleStock:         5,
		},
		{
			CategoryID:        catMap["stabilizer-tripod"],
			Name:              "DJI RS 3 Pro Gimbal Stabilizer Combo",
			Slug:              "dji-rs-3-pro-gimbal-combo",
			Brand:             "DJI",
			Description:       "Gimbal karbon 3-axis payload hingga 4.5kg lengkap dengan Ronin Image Transmitter dan Focus Motor.",
			Specifications:    map[string]interface{}{"max_payload": "4.5 kg", "battery_life": "12 Jam", "material": "Carbon Fiber"},
			ImageURL:          strPtr("https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=800&q=80"),
			MountType:         "universal",
			IsRentable:        true,
			RentalPricePerDay: 225000,
			IsSellable:        true,
			SalePrice:         12900000,
			SaleStock:         3,
		},
	}

	prodMap := make(map[string]uint)
	for _, p := range products {
		var existing models.Product
		if err := db.Where("slug = ?", p.Slug).First(&existing).Error; err == gorm.ErrRecordNotFound {
			_ = db.Create(&p).Error
			prodMap[p.Slug] = p.ID
		} else {
			prodMap[p.Slug] = existing.ID
		}
	}

	// 4. Unit Fisik (Minimal 2 unit per produk)
	unitsBySlug := map[string][]string{
		"sony-alpha-a7-iv-body-only":    {"FF-A7IV-01", "FF-A7IV-02"},
		"canon-eos-r6-mark-ii-body-only": {"FF-R6M2-01", "FF-R6M2-02"},
		"sony-fe-24-70mm-f28-gm-ii":      {"FF-SN2470-01", "FF-SN2470-02"},
		"sony-fe-50mm-f14-gm":            {"FF-SN50-01", "FF-SN50-02"},
		"canon-rf-24-70mm-f28l-is-usm":   {"FF-CN2470-01", "FF-CN2470-02"},
		"godox-sl150w-iii-led-softbox":   {"FF-GDX150-01", "FF-GDX150-02", "FF-GDX150-03"},
		"rode-wireless-pro-dual-mic":     {"FF-RWP-01", "FF-RWP-02", "FF-RWP-03"},
		"dji-rs-3-pro-gimbal-combo":      {"FF-RS3P-01", "FF-RS3P-02"},
	}

	for slug, serials := range unitsBySlug {
		pid := prodMap[slug]
		for _, sn := range serials {
			var existing models.EquipmentUnit
			if err := db.Where("serial_number = ?", sn).First(&existing).Error; err == gorm.ErrRecordNotFound {
				_ = db.Create(&models.EquipmentUnit{
					ProductID:       pid,
					SerialNumber:    sn,
					ConditionStatus: "Tersedia",
					ConditionNotes:  strPtr("Kondisi prima, siap produksi"),
				}).Error
			}
		}
	}

	// 5. Relasi Kompatibilitas Kamera - Lensa
	compatPairs := []struct {
		CamSlug  string
		LensSlug string
		Note     string
	}{
		{"sony-alpha-a7-iv-body-only", "sony-fe-24-70mm-f28-gm-ii", "Native Sony E-Mount (Full Autofocus & Eye-AF)"},
		{"sony-alpha-a7-iv-body-only", "sony-fe-50mm-f14-gm", "Native Sony E-Mount (Full Autofocus & Aperture Ring)"},
		{"canon-eos-r6-mark-ii-body-only", "canon-rf-24-70mm-f28l-is-usm", "Native Canon RF Mount (Coordinated IS & Dual Pixel AF)"},
	}

	for _, pair := range compatPairs {
		pID := prodMap[pair.CamSlug]
		cID := prodMap[pair.LensSlug]
		var existing models.ProductCompatibility
		if err := db.Where("product_id = ? AND compatible_product_id = ?", pID, cID).First(&existing).Error; err == gorm.ErrRecordNotFound {
			_ = db.Create(&models.ProductCompatibility{
				ProductID:           pID,
				CompatibleProductID: cID,
				CompatibilityNote:   pair.Note,
			}).Error
		}
	}
}