# PowerShell script to generate bulletin JSON files for all departments and weeks

# Department mappings with their Year 1 Semester 1 subjects
$departments = @{
    "prep" = @(
        @{ ar = "ميكانيكا هندسية (1)"; en = "Engineering Mechanics (1)" },
        @{ ar = "رياضيات هندسية (1)"; en = "Engineering Mathematics (1)" },
        @{ ar = "فيزياء هندسية (1)"; en = "Engineering Physics (1)" },
        @{ ar = "الرسم الهندسي (1) والإسقاط"; en = "Engineering Drawing (1) & Projection" },
        @{ ar = "كيمياء هندسية"; en = "Engineering Chemistry" },
        @{ ar = "اللغة الإنجليزية الفنية (1)"; en = "Technical English (1)" },
        @{ ar = "تاريخ الهندسة والتكنولوجيا"; en = "History of Engineering & Technology" }
    )
    "electrical" = @(
        @{ ar = "دوائر كهربائية (1)"; en = "Electric Circuits (1)" },
        @{ ar = "برمجة الحاسوب (2)"; en = "Computer Programming (2)" },
        @{ ar = "الديناميكا الحرارية"; en = "Thermodynamics" },
        @{ ar = "الإحصاء والاحتمالات"; en = "Statistics & Probability" },
        @{ ar = "رياضيات هندسية (3)"; en = "Engineering Mathematics (3)" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" },
        @{ ar = "متطلب جامعي (1)"; en = "University Elective (1)" }
    )
    "electronics" = @(
        @{ ar = "هندسة إلكترونية (1)"; en = "Electronic Engineering (1)" },
        @{ ar = "أجهزة وقياسات"; en = "Devices & Measurements" },
        @{ ar = "دوائر كهربائية (1)"; en = "Electric Circuits (1)" },
        @{ ar = "رياضيات هندسية (6)"; en = "Engineering Mathematics (6)" },
        @{ ar = "فيزياء هندسية (3)"; en = "Engineering Physics (3)" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" },
        @{ ar = "متطلب جامعي (1)"; en = "University Requirement (1)" }
    )
    "cs" = @(
        @{ ar = "برمجة الحاسوب (2)"; en = "Computer Programming (2)" },
        @{ ar = "دوائر كهربائية (1)"; en = "Electric Circuits (1)" },
        @{ ar = "الإحصاء والاحتمالات"; en = "Statistics & Probability" },
        @{ ar = "رياضيات هندسية (5)"; en = "Engineering Mathematics (5)" },
        @{ ar = "فيزياء هندسية (3)"; en = "Engineering Physics (3)" },
        @{ ar = "ميكانيكا هندسية (3)"; en = "Engineering Mechanics (3)" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" }
    )
    "mechanical-power" = @(
        @{ ar = "ديناميكا حرارية (1)"; en = "Thermodynamics (1)" },
        @{ ar = "تكنولوجيا الإنتاج"; en = "Production Technology" },
        @{ ar = "علم المواد"; en = "Material Science" },
        @{ ar = "الهندسة الكهربائية والإلكترونية"; en = "Electrical & Electronic Engineering" },
        @{ ar = "رياضيات هندسية (3)"; en = "Engineering Mathematics (3)" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" },
        @{ ar = "متطلب جامعي (1)"; en = "University Requirement (1)" }
    )
    "mechanical-production" = @(
        @{ ar = "أساسيات ميكانيكا المواد الصلبة"; en = "Fundamentals of Solid Mechanics" },
        @{ ar = "تكنولوجيا الإنتاج (1)"; en = "Production Technology (1)" },
        @{ ar = "ديناميكا حرارية"; en = "Thermodynamics" },
        @{ ar = "الإحصاء والاحتمالات"; en = "Statistics & Probability" },
        @{ ar = "علم المواد"; en = "Material Science" },
        @{ ar = "رياضيات هندسية (4)"; en = "Engineering Mathematics (4)" },
        @{ ar = "متطلب جامعي (1)"; en = "University Requirement (1)" }
    )
    "civil" = @(
        @{ ar = "تحليل إنشائي (1)"; en = "Structural Analysis (1)" },
        @{ ar = "الرفع المساحي (المستوي)"; en = "Plane Surveying" },
        @{ ar = "الرسم المدني (1)"; en = "Civil Drawing (1)" },
        @{ ar = "رياضيات هندسية (3)"; en = "Engineering Mathematics (3)" },
        @{ ar = "علم المواد"; en = "Material Science" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" }
    )
    "architecture" = @(
        @{ ar = "التصميم المعماري (1) — أ"; en = "Architectural Design (1) — A" },
        @{ ar = "إنشاء مباني (مستمر)"; en = "Building Construction (Continuous)" },
        @{ ar = "تاريخ ونظريات العمارة (1)"; en = "History & Theories of Architecture (1)" },
        @{ ar = "دراسات بصرية"; en = "Visual Studies" },
        @{ ar = "نظرية المنشآت"; en = "Structural Theory" },
        @{ ar = "الإنجليزية الفنية (2)"; en = "Technical English (2)" },
        @{ ar = "أخلاقيات المهنة"; en = "Professional Ethics" }
    )
}

# Create bulletin files for all weeks and departments
for ($week = 1; $week -le 15; $week++) {
    $weekStr = "week-$('{0:d2}' -f $week)"
    $weekPath = "e:\ZESU NEW\content\bulletins\2024-2025\$weekStr"
    
    foreach ($dept in $departments.Keys) {
        $subjects = $departments[$dept]
        $jsonArray = @()
        
        foreach ($subject in $subjects) {
            $jsonArray += @{
                subject = $subject.ar
                subjectEn = $subject.en
                topics = ""
                links = @()
                updatedAt = "2024-09-14T00:00:00Z"
            }
        }
        
        $jsonContent = $jsonArray | ConvertTo-Json -Depth 4
        $filePath = "$weekPath\$dept.json"
        $jsonContent | Out-File -FilePath $filePath -Encoding UTF8
        Write-Host "Created $filePath"
    }
}

Write-Host "All bulletin files created successfully!"