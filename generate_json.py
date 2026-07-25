import csv
import json

def build_gdp_json():
    # 1. Read metadata country
    meta_country = {}
    with open('c:/Class/Metadata_Country_API_NY.GDP.PCAP.CD_DS2_en_csv_v2_33610.csv', 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            code = row['Country Code'].strip()
            if code:
                meta_country[code] = {
                    'region': row.get('Region', '').strip(),
                    'income_group': row.get('IncomeGroup', '').strip(),
                    'special_notes': row.get('SpecialNotes', '').strip(),
                    'table_name': row.get('TableName', '').strip()
                }

    # 2. Read main data CSV
    # Skip leading metadata lines in the CSV if needed
    lines = []
    with open('c:/Class/API_NY.GDP.PCAP.CD_DS2_en_csv_v2_33610.csv', 'r', encoding='utf-8-sig') as f:
        lines = f.readlines()
    
    # find header line
    header_idx = -1
    for idx, line in enumerate(lines):
        if '"Country Name","Country Code"' in line or 'Country Name,Country Code' in line:
            header_idx = idx
            break
            
    if header_idx == -1:
        raise ValueError("Header not found in main CSV")
        
    csv_data = lines[header_idx:]
    reader = csv.DictReader(csv_data)
    
    # Identify year columns
    years = [field for field in reader.fieldnames if field.isdigit()]
    years.sort(key=int)

    countries = []
    aggregates = []

    regions_set = set()
    income_groups_set = set()

    for row in reader:
        c_code = row['Country Code'].strip()
        c_name = row['Country Name'].strip()
        if not c_code:
            continue
            
        meta = meta_country.get(c_code, {})
        region = meta.get('region', '')
        income_group = meta.get('income_group', '')
        special_notes = meta.get('special_notes', '')

        time_series = {}
        data_points_count = 0
        latest_val = None

        for yr in years:
            raw_val = row.get(yr, '').strip()
            if raw_val != '':
                try:
                    val = float(raw_val)
                    time_series[yr] = val
                    data_points_count += 1
                    latest_val = val
                except ValueError:
                    time_series[yr] = None
            else:
                time_series[yr] = None

        item = {
            'code': c_code,
            'name': c_name,
            'region': region,
            'income_group': income_group,
            'special_notes': special_notes,
            'time_series': time_series,
            'latest_val': latest_val,
            'data_points_count': data_points_count
        }

        if region and income_group:
            countries.append(item)
            regions_set.add(region)
            income_groups_set.add(income_group)
        else:
            aggregates.append(item)

    regions = sorted(list(regions_set))
    income_groups = sorted(list(income_groups_set))

    # Calculate regional averages per year
    regional_averages = {r: {} for r in regions}
    for r in regions:
        region_countries = [c for c in countries if c['region'] == r]
        for yr in years:
            vals = [c['time_series'][yr] for c in region_countries if c['time_series'][yr] is not None]
            if vals:
                regional_averages[r][yr] = sum(vals) / len(vals)
            else:
                regional_averages[r][yr] = None

    output = {
        'years': years,
        'countries': countries,
        'aggregates': aggregates,
        'regions': regions,
        'income_groups': income_groups,
        'regional_averages': regional_averages
    }

    with open('c:/Class/gdp_data.json', 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2)

    print(f"Generated gdp_data.json successfully with {len(countries)} countries and {len(aggregates)} aggregates across {len(years)} years.")

if __name__ == '__main__':
    build_gdp_json()
