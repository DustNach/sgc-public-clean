# author: Javier Ignacio Loncon Barria
# Generated manually for audit log table

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('enrollments', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='RegistroAuditLog',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('id_registro', models.BigIntegerField(db_index=True)),
                ('usuario', models.CharField(max_length=50)),
                ('accion', models.CharField(choices=[('CREATE', 'Crear'), ('UPDATE', 'Actualizar'), ('DELETE', 'Eliminar')], max_length=20)),
                ('campo_modificado', models.CharField(blank=True, max_length=100, null=True)),
                ('valor_anterior', models.TextField(blank=True, null=True)),
                ('valor_nuevo', models.TextField(blank=True, null=True)),
                ('timestamp', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('ip_address', models.GenericIPAddressField(blank=True, null=True)),
                ('user_agent', models.CharField(blank=True, max_length=500, null=True)),
            ],
            options={
                'db_table': 'registro_audit_log',
                'ordering': ['-timestamp'],
            },
        ),
        migrations.AddIndex(
            model_name='registroauditlog',
            index=models.Index(fields=['id_registro', '-timestamp'], name='registro_au_id_regi_idx'),
        ),
        migrations.AddIndex(
            model_name='registroauditlog',
            index=models.Index(fields=['usuario', '-timestamp'], name='registro_au_usuario_idx'),
        ),
    ]
