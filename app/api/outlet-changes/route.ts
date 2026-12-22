import {NextResponse} from 'next/server';
import {getAuthenticatedContext} from '../../../lib/supabase-auth';

export async function GET(){
  try{const {profile,admin}=await getAuthenticatedContext();
    const q=admin.from('noo_outlet_change_requests').select('*,noo_outlets(customer_name,owner_name,phone,payment,requested_credit_limit,noo_batches(branch_id,salesman_id,salesmen(salesman_name),branches(branch_name,workplace_code)))').order('created_at',{ascending:false});
    const scoped=['SALES_MANAGER','GENERAL_MANAGER','ADMIN'].includes(profile.role)?q.eq('status',profile.role==='SALES_MANAGER'?'SM_REVIEW':'GM_REVIEW'):q.eq('requested_by',profile.id);
    const {data,error}=await scoped;if(error)throw error;return NextResponse.json({data:data||[]});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Gagal membaca perubahan outlet'},{status:400})}
}

export async function POST(req:Request){
  try{const {profile,admin}=await getAuthenticatedContext();if(!['SUPERVISOR_SALES','ADMIN'].includes(profile.role))return NextResponse.json({error:'Hanya Supervisor atau Admin yang dapat mengajukan perubahan'},{status:403});const b=await req.json();if(!b.outlet_id||!b.change_type||!b.reason?.trim())return NextResponse.json({error:'Outlet, tipe perubahan, dan alasan wajib diisi'},{status:400});const proposed=b.proposed_changes||{value:b.value};if(b.change_type==='DATA'&&!proposed.customer_name&&!proposed.owner_name&&!proposed.address)proposed.customer_name=proposed.value;if(b.change_type==='PAYMENT'&&!proposed.payment)proposed.payment=String(proposed.value||'').toUpperCase();if(b.change_type==='CREDIT_LIMIT'&&!proposed.limit)proposed.limit=proposed.value;const {data:outlet,error:oe}=await admin.from('noo_outlets').select('id,batch_id,noo_batches(supervisor_id)').eq('id',b.outlet_id).single();if(oe||!outlet)throw oe||new Error('Outlet tidak ditemukan');const batch=Array.isArray(outlet.noo_batches)?outlet.noo_batches[0]:outlet.noo_batches;if(profile.role!=='ADMIN'&&batch?.supervisor_id!==profile.id)return NextResponse.json({error:'Anda tidak berwenang mengubah outlet ini'},{status:403});const {data,error}=await admin.from('noo_outlet_change_requests').insert({outlet_id:b.outlet_id,requested_by:profile.id,change_type:b.change_type,proposed_changes:proposed,reason:b.reason.trim(),status:'SM_REVIEW'}).select().single();if(error)throw error;await admin.from('noo_activity_logs').insert({user_id:profile.id,action:'CREATE_CHANGE_REQUEST',entity_type:'noo_outlet_change_requests',entity_id:data.id,new_value:data});return NextResponse.json({data},{status:201});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Gagal membuat perubahan outlet'},{status:400})}
}
