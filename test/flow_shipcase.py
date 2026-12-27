def run(p,narrow,snap,out):
    from playwright.sync_api import expect
    e=p.locator
    ticket=lambda i:e('.ticket[data-index="'+str(i)+'"]')
    metric=lambda s:e('.metric[data-state="'+s+'"]')
    p.evaluate('document.fonts.ready')
    e('#stats button').first.wait_for()
    def take(name):
        snap(name,{'stats':'#stats','sheet':'#paper','folder':'#list','drop':'#drop','load':'#load','export':'#export','edit':'#edit'})
    assert e('.ticket').count()==8
    assert metric('collision').locator('strong').inner_text()=='2'
    assert 'Blue Hour' in e('#issues').inner_text()
    take('example')
    e('#load').click()
    e('#uploads').set_input_files({'name':'wrong.csv','mimeType':'text/csv','buffer':b'project,project\nA,B'})
    e('#scan').click()
    expect(e('#warning')).to_contain_text('unique')
    p.keyboard.press('Escape')
    assert e('.ticket').count()==8
    with p.expect_download() as dx:e('#save').click()
    roster=dx.value.path().read_bytes()
    e('#load').click()
    def file(name,blob=b'Example'):
        return {'name':name,'mimeType':'text/csv' if name.endswith('.csv') else 'text/plain','buffer':blob}
    local=[file(slug+'.'+ext) for slug in ('atlas','tide','rail','clay','night','patch','wind','cabinet') for ext in ('md','png') if slug!='patch' or ext!='png']
    e('#uploads').set_input_files([file('roster.csv',roster),*local])
    expect(e('#selection')).to_contain_text('16 selected')
    take('select')
    e('#scan').click()
    expect(e('#origin')).to_contain_text('roster.csv')
    take('found')
    metric('collision').click()
    assert e('.ticket').count()==2
    take('double')
    e('#edit').click()
    e('input[name=repo]').fill('https://code.example/studio/atlas')
    take('edit')
    e('#editForm button[type=submit]').click()
    assert metric('collision').locator('strong').inner_text()=='0'
    assert metric('packed').locator('strong').inner_text()=='4'
    take('fixed')
    ticket(2).click()
    assert e('#checks li.warn').count()==1
    assert 'video URL' in e('#checks .warn').inner_text()
    take('film')
    e('#query').fill('Commons')
    assert e('.ticket').count()==1 and e('#project').inner_text()=='Patchwork'
    e('#query').fill('')
    ticket(3).click()
    assert 'Receipt logged' in e('#count').inner_text()
    take('receipt')
    e('#query').fill('not a project')
    assert e('#empty').is_visible()
    e('#clear').click()
    with p.expect_download() as export:e('#export').click()
    content=export.value.path().read_text(encoding='utf-8-sig')
    assert 'https:' not in content and len(content.splitlines())==9
    e('#help').click()
    assert e('#guide').is_visible()
    p.keyboard.press('Escape')
    e('#reset').click()
    assert e('#replace').is_visible()
    e('#replaceOk').click()
    e('#addrow').click()
    e('input[name=project]').fill('Shift report')
    e('#editForm button[type=submit]').click()
    assert e('.ticket').count()==1 and e('#project').inner_text()=='Shift report'
    assert e('#checks .warn').count()==6
